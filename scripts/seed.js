const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dns = require('dns');

try {
  dns.setServers(['8.8.8.8', '1.1.1.1']);
} catch (e) {}

const uri = 'mongodb+srv://naseembano2k25_db_user:fHYvpmAS2pT3pHW4@surveyportalavencix.hayxpeu.mongodb.net/avencix_survey_db?appName=surveyportalavencix';

async function seed() {
  console.log('Connecting to MongoDB Atlas...');
  await mongoose.connect(uri);
  console.log('Connected successfully!');

  const db = mongoose.connection.db;

  // Hash passwords
  const adminPasswordHash = await bcrypt.hash('admin123', 10);
  const agentPasswordHash = await bcrypt.hash('agent123', 10);

  // 1. Users
  const usersCollection = db.collection('users');
  await usersCollection.deleteMany({});

  const adminResult = await usersCollection.insertOne({
    name: 'Avencix Admin',
    email: 'admin@avencix.com',
    passwordHash: adminPasswordHash,
    role: 'admin',
    status: 'active',
    assignedCampaigns: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const agent1Result = await usersCollection.insertOne({
    name: 'Rajesh Kumar (Field Agent)',
    email: 'agent1@avencix.com',
    passwordHash: agentPasswordHash,
    role: 'agent',
    status: 'active',
    assignedCampaigns: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  const agent2Result = await usersCollection.insertOne({
    name: 'Priya Sharma (Field Agent)',
    email: 'agent2@avencix.com',
    passwordHash: agentPasswordHash,
    role: 'agent',
    status: 'active',
    assignedCampaigns: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  console.log('User accounts created cleanly!');

  // 2. Templates
  const templatesCollection = db.collection('surveytemplates');
  await templatesCollection.deleteMany({});

  const mobileTemplateResult = await templatesCollection.insertOne({
    title: 'Mobile Shopkeeper Audit',
    category: 'retail',
    createdBy: adminResult.insertedId,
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
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // 3. Campaigns
  const campaignsCollection = db.collection('campaigns');
  await campaignsCollection.deleteMany({});

  const campaignResult = await campaignsCollection.insertOne({
    name: 'Q3 Metro Mobile Shopkeepers Survey',
    surveyTemplateId: mobileTemplateResult.insertedId,
    surveyTemplateVersion: 1,
    startDate: new Date('2026-08-01'),
    endDate: new Date('2026-09-30'),
    targetLocation: 'Mumbai & Delhi Metro Markets',
    targetResponseCount: 50,
    assignedAgents: [agent1Result.insertedId, agent2Result.insertedId],
    status: 'active',
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  // Update agents' assigned campaigns
  await usersCollection.updateMany(
    { _id: { $in: [agent1Result.insertedId, agent2Result.insertedId] } },
    { $set: { assignedCampaigns: [campaignResult.insertedId] } }
  );

  // 4. Sample Responses
  const responsesCollection = db.collection('surveyresponses');
  await responsesCollection.deleteMany({});

  await responsesCollection.insertMany([
    {
      surveyTemplateId: mobileTemplateResult.insertedId,
      surveyTemplateVersion: 1,
      campaignId: campaignResult.insertedId,
      submittedBy: agent1Result.insertedId,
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
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ]);

  // 5. Notifications
  const notificationsCollection = db.collection('notifications');
  await notificationsCollection.deleteMany({});

  await notificationsCollection.insertOne({
    type: 'system_initialized',
    message: 'AvencixAI Survey Platform initialized with seed data.',
    relatedCampaignId: campaignResult.insertedId,
    forRole: 'all',
    read: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  console.log('Seeding completed successfully!');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seeding error:', err);
  process.exit(1);
});
