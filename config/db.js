const mongoose = require('mongoose');

// กำหนด URL ของ MongoDB (ตรวจสอบว่าเปิดโปรแกรม MongoDB หรือยัง)
const dbUrl = 'mongodb://127.0.0.1:27017/ITMISHOP';

const connectDB = async () => {
    try {
        await mongoose.connect(dbUrl, {
            serverSelectionTimeoutMS: 5000, // รอการเชื่อมต่อสูงสุด 5 วินาที
        });
        console.log('✅ MongoDB Connected successfully to ITMISHOP');
    } catch (err) {
        console.error('❌ MongoDB Connection Error:', err.message);
        console.log('💡 คำแนะนำ: ตรวจสอบว่าเปิดโปรแกรม MongoDB Server (mongod) หรือ MongoDB Compass หรือยัง');
    }
};

// รันการเชื่อมต่อ
connectDB();

// จัดการเหตุการณ์ต่างๆ ของการเชื่อมต่อ
mongoose.connection.on('error', err => {
    console.error('🔴 MongoDB Runtime Error:', err);
});

mongoose.connection.on('disconnected', () => {
    console.log('🟠 MongoDB disconnected');
});

process.on('SIGINT', async () => {
    await mongoose.connection.close();
    console.log('🔴 MongoDB connection closed due to app termination');
    process.exit(0);
});

module.exports = connectDB;
