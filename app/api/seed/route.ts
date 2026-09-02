import { NextResponse } from 'next/server';
import connectToDatabase from '@/lib/db';
import User from '@/lib/models/User';
import SurveyTemplate from '@/lib/models/SurveyTemplate';
import Campaign from '@/lib/models/Campaign';
import SurveyResponse from '@/lib/models/SurveyResponse';
import Notification from '@/lib/models/Notification';
import bcrypt from 'bcryptjs';

export async function POST() {
  try {
    await connectToDatabase();

    // 1. Seed Users
    const adminPasswordHash = await bcrypt.hash('admin123', 10);
    const agentPasswordHash = await bcrypt.hash('agent123', 10);

    const adminUser = await User.findOneAndUpdate(
      { email: 'admin@avencix.com' },
      {
        name: 'Avencix Admin',
        email: 'admin@avencix.com',
        passwordHash: adminPasswordHash,
        role: 'admin',
        status: 'active',
      },
      { upsert: true, new: true }
    );

    const agent1 = await User.findOneAndUpdate(
      { email: 'agent1@avencix.com' },
      {
        name: 'Rajesh Kumar (Field Agent)',
        email: 'agent1@avencix.com',
        passwordHash: agentPasswordHash,
        role: 'agent',
        status: 'active',
      },
      { upsert: true, new: true }
    );

    const agent2 = await User.findOneAndUpdate(
      { email: 'agent2@avencix.com' },
      {
        name: 'Priya Sharma (Field Agent)',
        email: 'agent2@avencix.com',
        passwordHash: agentPasswordHash,
        role: 'agent',
        status: 'active',
      },
      { upsert: true, new: true }
    );

    // 2. Seed Survey Templates
    const mobileTemplate = await SurveyTemplate.findOneAndUpdate(
      { title: 'Mobile Shopkeeper Audit' },
      {
        title: 'Mobile Shopkeeper Audit',
        category: 'retail',
        createdBy: adminUser._id,
        status: 'active',
        version: 1,
        questions: [
          { id: 'q_shop_name', label: 'Shop Name', type: 'text', required: true },
          { id: 'q_owner_name', label: 'Owner Name', type: 'text', required: true },
          {
            id: 'q_shop_type',
            label: 'Shop Category',
            type: 'single_choice',
            required: true,
            options: ['Multi-brand Retailer', 'Exclusive Brand Outlet', 'Repair & Accessories', 'Kiosk / Stall'],
          },
          {
            id: 'q_brands',
            label: 'Top Selling Brands',
            type: 'multi_choice',
            required: false,
            options: ['Samsung', 'Apple', 'Xiaomi', 'Vivo', 'Realme', 'OnePlus'],
          },
          { id: 'q_satisfaction', label: 'Overall Stock Rating', type: 'rating', required: true },
          { id: 'q_shop_photo', label: 'Shop Front Photo', type: 'photo', required: false },
          { id: 'q_gst_doc', label: 'GST Certificate Document', type: 'document', required: false },
          { id: 'q_location', label: 'Store GPS Location', type: 'gps_location', required: true },
        ],
      },
      { upsert: true, new: true }
    );

    const carTemplate = await SurveyTemplate.findOneAndUpdate(
      { title: 'Car Showroom Inspection' },
      {
        title: 'Car Showroom Inspection',
        category: 'automotive',
        createdBy: adminUser._id,
        status: 'active',
        version: 1,
        questions: [
          { id: 'q_dealer_name', label: 'Dealership Name', type: 'text', required: true },
          {
            id: 'q_brand',
            label: 'Primary Vehicle Brand',
            type: 'single_choice',
            required: true,
            options: ['Hyundai', 'Tata Motors', 'Mahindra', 'Maruti Suzuki', 'Toyota'],
          },
          { id: 'q_display_cars', label: 'Number of Display Vehicles', type: 'number', required: true },
          { id: 'q_test_drive', label: 'Test Drive Available?', type: 'single_choice', required: true, options: ['Yes', 'No'] },
          {
            id: 'q_test_cars',
            label: 'Test Drive Models Available',
            type: 'text',
            required: false,
            conditionalOn: { questionId: 'q_test_drive', equals: 'Yes' },
          },
          { id: 'q_location', label: 'Showroom GPS Coordinates', type: 'gps_location', required: true },
        ],
      },
      { upsert: true, new: true }
    );

    // 3. Seed Campaigns
    const mobileCampaign = await Campaign.findOneAndUpdate(
      { name: 'Q3 Metro Mobile Shopkeepers Survey' },
      {
        name: 'Q3 Metro Mobile Shopkeepers Survey',
        surveyTemplateId: mobileTemplate._id,
        surveyTemplateVersion: 1,
        startDate: new Date('2026-08-01'),
        endDate: new Date('2026-09-30'),
        targetLocation: 'Mumbai & Delhi Metro Markets',
        targetResponseCount: 50,
        assignedAgents: [agent1._id, agent2._id],
        status: 'active',
      },
      { upsert: true, new: true }
    );

    // Update agents' assignedCampaigns
    await User.updateMany(
      { _id: { $in: [agent1._id, agent2._id] } },
      { $addToSet: { assignedCampaigns: mobileCampaign._id } }
    );

    // 4. Seed Sample Responses
    const sampleResponses = [
      {
        surveyTemplateId: mobileTemplate._id,
        surveyTemplateVersion: 1,
        campaignId: mobileCampaign._id,
        submittedBy: agent1._id,
        location: { lat: 19.076, lng: 72.8777 },
        answers: {
          q_shop_name: 'Metro Cellular World',
          q_owner_name: 'Suresh Patel',
          q_shop_type: 'Multi-brand Retailer',
          q_brands: ['Samsung', 'Xiaomi', 'Vivo'],
          q_satisfaction: 4,
          q_location: '19.0760, 72.8777',
          q_shop_photo: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
        },
        attachments: [
          {
            questionId: 'q_shop_photo',
            cloudinaryUrl: 'https://res.cloudinary.com/demo/image/upload/sample.jpg',
            resourceType: 'image',
          },
        ],
        submittedAt: new Date(),
        syncStatus: 'synced',
      },
      {
        surveyTemplateId: mobileTemplate._id,
        surveyTemplateVersion: 1,
        campaignId: mobileCampaign._id,
        submittedBy: agent2._id,
        location: { lat: 28.6139, lng: 77.209 },
        answers: {
          q_shop_name: 'Connaught Mobile Kiosk',
          q_owner_name: 'Amit Verma',
          q_shop_type: 'Kiosk / Stall',
          q_brands: ['Apple', 'OnePlus'],
          q_satisfaction: 5,
          q_location: '28.6139, 77.2090',
        },
        submittedAt: new Date(Date.now() - 86400000),
        syncStatus: 'synced',
      },
    ];

    for (const resp of sampleResponses) {
      await SurveyResponse.create(resp);
    }

    // 5. Seed System Notifications
    await Notification.create({
      type: 'system_initialized',
      message: 'AvencixAI Dynamic Survey Platform initialized successfully with seed data.',
      relatedCampaignId: mobileCampaign._id,
      forRole: 'all',
    });

    return NextResponse.json({
      message: 'Database seeded successfully!',
      credentials: {
        admin: { email: 'admin@avencix.com', password: 'admin123' },
        agent1: { email: 'agent1@avencix.com', password: 'agent123' },
        agent2: { email: 'agent2@avencix.com', password: 'agent123' },
      },
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Failed to seed database' }, { status: 500 });
  }
}
