import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import Campaign from '@/lib/models/Campaign';
import SurveyTemplate from '@/lib/models/SurveyTemplate';
import SurveyResponse from '@/lib/models/SurveyResponse';
import User from '@/lib/models/User';
import { requireRole } from '@/lib/auth-guards';
import ExcelJS from 'exceljs';

export async function GET(req: Request) {
  const auth = await requireRole('admin');
  if ('response' in auth) {
    return auth.response;
  }

  try {
    await connectToDatabase();
    const { searchParams } = new URL(req.url);
    const campaignId = searchParams.get('campaignId');

    if (!campaignId) {
      return NextResponse.json({ error: 'campaignId query parameter is required' }, { status: 400 });
    }

    const campaign = await Campaign.findById(campaignId);
    if (!campaign) {
      return NextResponse.json({ error: 'Campaign not found' }, { status: 404 });
    }

    const template = await SurveyTemplate.findById(campaign.surveyTemplateId);
    if (!template) {
      return NextResponse.json({ error: 'Survey template not found for this campaign' }, { status: 404 });
    }

    const responses = await SurveyResponse.find({ campaignId })
      .populate('submittedBy', 'name email')
      .sort({ submittedAt: -1 });

    // Create ExcelJS Workbook and Sheet
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'AvencixAI Survey Platform';
    workbook.created = new Date();

    const sheetName = campaign.name.substring(0, 31).replace(/[:\\/?*\[\]]/g, '');
    const worksheet = workbook.addWorksheet(sheetName || 'Responses');

    // Build Dynamic Columns from Survey Template Question List
    const baseColumns = [
      { header: 'Response ID', key: 'responseId', width: 25 },
      { header: 'Submitted At', key: 'submittedAt', width: 20 },
      { header: 'Agent Name', key: 'agentName', width: 22 },
      { header: 'Agent Email', key: 'agentEmail', width: 25 },
      { header: 'GPS Coordinates', key: 'gpsCoordinates', width: 22 },
      { header: 'Google Maps Link', key: 'googleMapsLink', width: 35 },
    ];

    const questionColumns = template.questions.map((q) => ({
      header: q.label,
      key: `q_${q.id}`,
      width: Math.max(20, q.label.length + 5),
    }));

    worksheet.columns = [...baseColumns, ...questionColumns];

    // Format Header Row
    const headerRow = worksheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    headerRow.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF0284C7' }, // Avencix sky-600
    };
    headerRow.alignment = { vertical: 'middle', horizontal: 'center' };
    headerRow.height = 24;

    // Add Rows for each response
    responses.forEach((resp) => {
      const agent = resp.submittedBy as any;
      const lat = resp.location?.lat;
      const lng = resp.location?.lng;
      const gpsStr = lat && lng ? `${lat}, ${lng}` : 'N/A';
      const mapsUrl = lat && lng ? `https://www.google.com/maps?q=${lat},${lng}` : null;

      const rowValues: Record<string, any> = {
        responseId: resp._id.toString(),
        submittedAt: new Date(resp.submittedAt).toLocaleString(),
        agentName: agent?.name || 'Deleted Agent',
        agentEmail: agent?.email || 'N/A',
        gpsCoordinates: gpsStr,
        googleMapsLink: mapsUrl ? { text: 'Open in Google Maps', hyperlink: mapsUrl } : 'N/A',
      };

      // Populate Dynamic Question Answers
      template.questions.forEach((q) => {
        const val = resp.answers ? resp.answers[q.id] : undefined;

        if (val === undefined || val === null) {
          rowValues[`q_${q.id}`] = '';
        } else if (q.type === 'photo' || q.type === 'document') {
          // Photo/Document exported as Clickable Hyperlink
          if (typeof val === 'string' && val.startsWith('http')) {
            rowValues[`q_${q.id}`] = {
              text: `View Attachment (${q.type})`,
              hyperlink: val,
            };
          } else {
            rowValues[`q_${q.id}`] = String(val);
          }
        } else if (q.type === 'gps_location') {
          if (typeof val === 'string' && val.includes(',')) {
            const [gLat, gLng] = val.split(',').map((s) => s.trim());
            const gMaps = `https://www.google.com/maps?q=${gLat},${gLng}`;
            rowValues[`q_${q.id}`] = { text: val, hyperlink: gMaps };
          } else {
            rowValues[`q_${q.id}`] = val;
          }
        } else if (Array.isArray(val)) {
          rowValues[`q_${q.id}`] = val.join(', ');
        } else {
          rowValues[`q_${q.id}`] = String(val);
        }
      });

      const addedRow = worksheet.addRow(rowValues);

      // Hyperlink formatting for cells
      template.questions.forEach((q, idx) => {
        const colIndex = baseColumns.length + idx + 1;
        const cell = addedRow.getCell(colIndex);
        if (cell.value && typeof cell.value === 'object' && 'hyperlink' in cell.value) {
          cell.font = { color: { argb: 'FF0284C7' }, underline: true };
        }
      });

      const mapsCell = addedRow.getCell(6); // Google Maps Link column
      if (mapsCell.value && typeof mapsCell.value === 'object' && 'hyperlink' in mapsCell.value) {
        mapsCell.font = { color: { argb: 'FF0284C7' }, underline: true };
      }
    });

    // Write to Buffer and return HTTP download response (no filesystem writes!)
    const buffer = await workbook.xlsx.writeBuffer();

    const filename = `${campaign.name.replace(/[^a-zA-Z0-9_-]/g, '_')}_Responses.xlsx`;

    return new NextResponse(buffer as any, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to export Excel report' }, { status: 500 });
  }
}
