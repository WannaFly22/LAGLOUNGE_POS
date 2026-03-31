const mongoose = require('mongoose');
const Employee = require('./models/employees');
const Product = require('./models/products');
const Member = require('./models/members');
const connectDB = require('./config/db');

async function seed() {
    try {
        await connectDB();
        
        console.log('🔄 กำลังเตรียมข้อมูลเริ่มต้น...');
        
        // Clear existing data
        await Employee.deleteMany({});
        await Product.deleteMany({});
        await Member.deleteMany({});
        console.log('✅ ลบข้อมูลเก่าเรียบร้อย');

        // Add Owner/Admin
        const ownerData = await Employee.create({
            username: 'admin',
            password: 'admin123',
            name: 'ผู้จัดการร้าน (Owner)',
            role: 'Owner',
            phone: '0812345678',
            email: 'admin@gameshop.com',
            status: 'Active'
        });
        console.log('✅ เพิ่มบัญชี Owner:', ownerData.name);

        // Add Staff
        const staffData = await Employee.create({
            username: 'staff',
            password: 'staff123',
            name: 'พนักงานขาย (Staff)',
            role: 'Staff',
            phone: '0898765432',
            email: 'staff@gameshop.com',
            status: 'Active'
        });
        console.log('✅ เพิ่มบัญชี Staff:', staffData.name);

        // Add Sample Products (Game Store)
        const productsData = await Product.create([
            {
                name: 'Minecraft',
                price: 1340,
                category: 'PC Games',
                stock: 50,
                description: 'Greatest Game of All Time!!',
                status: 'In Stock',
                image: ''
            },
            { 
                name: 'Elden Ring', 
                price: 1990, 
                category: 'PC Games', 
                stock: 50, 
                description: 'เกมแอ็คชั่น RPG ที่ได้รับรางวัลมากมาย', 
                status: 'In Stock',
                image: ''
            },
            { 
                name: 'The Legend of Zelda: Tears of the Kingdom', 
                price: 2290, 
                category: 'Console Games', 
                stock: 40, 
                description: 'เกมแอดเวนเจอร์ที่สุดยอดสำหรับ Nintendo Switch', 
                status: 'In Stock',
                image: ''
            },
            { 
                name: 'Crimson Desert', 
                price: 1990, 
                category: 'PC Games', 
                stock: 10, 
                description: 'เกม Action RPG กระแสนิยม', 
                status: 'In Stock',
                image: ''
            },
            { 
                name: 'Cyberpunk 2077', 
                price: 1590, 
                category: 'PC Games', 
                stock: 25, 
                description: 'เกม RPG ดิจิทัลพังก์ที่ได้รับการปรับปรุง', 
                status: 'In Stock',
                image: ''
            },
            { 
                name: 'FINAL FANTASY XVI', 
                price: 1690, 
                category: 'Console Games', 
                stock: 15, 
                description: 'เกมแนว Action RPG ดาร์คแฟนตาซีสุดยิ่งใหญ่ชูจุดเด่นด้วยระบบต่อสู้แบบแอคชั่นรวดเร็วเต็มรูปแบบ', 
                status: 'In Stock',
                image: ''
            },
        ]);
        console.log(`✅ เพิ่มเกม ${productsData.length} รายการ`);

        // Add Sample Members
        const membersData = await Member.create([
            {
                name: 'สมชาย เกมเมอร์',
                email: 'somchai@gameshop.com',
                phone: '0800000001',
                password: 'member123',
                points: 150,
                address: 'กรุงเทพมหานคร'
            },
            {
                name: 'สมหญิง เพลย์เยอร์',
                email: 'somying@gameshop.com',
                phone: '0800000002',
                password: 'member123',
                points: 200,
                address: 'ฉะเชิงเทรา'
            },
        ]);
        console.log(`✅ เพิ่มสมาชิก ${membersData.length} คน`);
        console.log('\n✨ ข้อมูลเริ่มต้นสำเร็จแล้ว!');
        console.log('\n📝 ข้อมูลเข้าสู่ระบบ:');
        console.log('  Owner: admin / admin123');
        console.log('  Staff: staff / staff123');
        console.log('  Member: somchai@gameshop.com / member123');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ เกิดข้อผิดพลาดในการสร้างข้อมูล:', error.message);
        process.exit(1);
    }
}

seed();
