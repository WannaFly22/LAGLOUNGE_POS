const mongoose = require('mongoose');
const bcrypt = require("bcryptjs");

const MemberSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: [true, 'กรุณาระบุชื่อสมาชิก'],
        trim: true 
    },
    email: { 
        type: String, 
        required: [true, 'กรุณาระบุอีเมล'],
        unique: [true, 'อีเมลนี้ถูกใช้งานแล้ว'],
        lowercase: true,
        match: [/^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/, 'กรุณาระบุอีเมลที่ถูกต้อง']
    },
    phone: { 
        type: String, 
        required: [true, 'กรุณาระบุเบอร์โทรศัพท์'],
        trim: true 
    },
    password: { 
        type: String, 
        required: [true, 'กรุณาระบุรหัสผ่าน'],
        minlength: [6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'],
        select: false // ไม่ดึงรหัสผ่านโดยค่าเริ่มต้น
    },
    points: { 
        type: Number, 
        default: 0,
        min: 0
    },
    address: { 
        type: String, 
        trim: true 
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
MemberSchema.pre('save', async function(next) {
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
MemberSchema.methods.comparePassword = async function (password) {
    return await bcrypt.compare(password, this.password);
};

// Method: Get member info without password
MemberSchema.methods.toJSON = function() {
    const obj = this.toObject();
    delete obj.password;
    return obj;
};

module.exports = mongoose.model("Member", MemberSchema);
