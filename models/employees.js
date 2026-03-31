const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const EmployeeSchema = new mongoose.Schema({
    username: { 
        type: String, 
        required: [true, 'กรุณาระบุชื่อผู้ใช้'],
        unique: [true, 'ชื่อผู้ใช้นี้ถูกใช้งานแล้ว'],
        trim: true,
        lowercase: true
    },
    password: { 
        type: String, 
        required: [true, 'กรุณาระบุรหัสผ่าน'],
        minlength: [6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'],
        select: false
    },
    name: { 
        type: String, 
        required: [true, 'กรุณาระบุชื่อพนักงาน'],
        trim: true
    },
    role: { 
        type: String, 
        enum: {
            values: ['Staff', 'Owner'],
            message: 'สิทธิ์ต้องเป็น Staff หรือ Owner เท่านั้น'
        },
        default: 'Staff'
    },
    phone: { 
        type: String, 
        trim: true 
    },
    email: {
        type: String,
        lowercase: true,
        match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'กรุณาระบุอีเมลที่ถูกต้อง']
    },
    status: {
        type: String,
        enum: ['Active', 'Inactive'],
        default: 'Active'
    },
    createdAt: { 
        type: Date, 
        default: Date.now 
    },
    updatedAt: { 
        type: Date, 
        default: Date.now 
    }
});

// Pre-save middleware: Hash password before saving
EmployeeSchema.pre('save', async function(next) {
    if (!this.isModified('password')) return next();
    
    try {
        const salt = await bcrypt.genSalt(10);
        this.password = await bcrypt.hash(this.password, salt);
        this.updatedAt = Date.now();
        next();
    } catch (error) {
        next(error);
    }
});

// Method: Compare password
EmployeeSchema.methods.comparePassword = async function(password) {
    return await bcrypt.compare(password, this.password);
};

// Method: Get employee info without password
EmployeeSchema.methods.toJSON = function() {
    const obj = this.toObject();
    delete obj.password;
    return obj;
};

module.exports = mongoose.model('Employee', EmployeeSchema);
