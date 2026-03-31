const mongoose = require('mongoose');

const ProductSchema = new mongoose.Schema({
    name: { 
        type: String, 
        required: [true, 'กรุณาระบุชื่อสินค้า'],
        trim: true,
        maxlength: [100, 'ชื่อสินค้าต้องไม่เกิน 100 ตัวอักษร']
    },
    price: { 
        type: Number, 
        required: [true, 'กรุณาระบุราคาสินค้า'],
        min: [0, 'ราคาต้องมากกว่าหรือเท่ากับ 0']
    },
    image: { 
        type: String, 
        default: '' 
    },
    description: { 
        type: String, 
        trim: true,
        maxlength: [500, 'รายละเอียดต้องไม่เกิน 500 ตัวอักษร']
    },
    category: { 
        type: String, 
        enum: {
            values: ['PC Games', 'Console Games', 'Mobile Games', 'Gaming Accessories', 'อื่นๆ'],
            message: 'หมวดหมู่ไม่ถูกต้อง'
        },
        default: 'อื่นๆ'
    },
    stock: { 
        type: Number, 
        default: 0,
        min: [0, 'จำนวนสต็อกต้องมากกว่าหรือเท่ากับ 0']
    },
    status: { 
        type: String, 
        enum: {
            values: ['In Stock', 'Out of Stock', 'Discontinued'],
            message: 'สถานะสินค้าไม่ถูกต้อง'
        },
        default: 'In Stock'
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

// Pre-save middleware: Update status based on stock
ProductSchema.pre('save', function(next) {
    if (this.stock === 0) {
        this.status = 'Out of Stock';
    } else if (this.status === 'Out of Stock' && this.stock > 0) {
        this.status = 'In Stock';
    }
    this.updatedAt = Date.now();
    next();
});

// Method: Get available products
ProductSchema.statics.getAvailable = function() {
    return this.find({ status: 'In Stock', stock: { $gt: 0 } });
};

module.exports = mongoose.model("Product", ProductSchema);
