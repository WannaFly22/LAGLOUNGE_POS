const mongoose = require("mongoose");

const SaleSchema = new mongoose.Schema({
    items: [{
        product: { 
            type: mongoose.Schema.Types.ObjectId, 
            ref: "Product",
            required: true
        },
        quantity: { 
            type: Number,
            required: [true, 'กรุณาระบุจำนวนสินค้า'],
            min: [1, 'จำนวนต้องมากกว่า 0']
        },
        priceAtSale: { 
            type: Number,
            required: true,
            min: [0, 'ราคาต้องมากกว่าหรือเท่ากับ 0']
        }
    }],
    member: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: "Member",
        default: null
    },
    employee: { 
        type: mongoose.Schema.Types.ObjectId, 
        ref: "Employee",
        required: true
    },
    subtotal: { 
        type: Number,
        required: true,
        min: 0
    },
    discount: { 
        type: Number, 
        default: 0,
        min: [0, 'ส่วนลดต้องมากกว่าหรือเท่ากับ 0']
    },
    totalPrice: { 
        type: Number,
        required: true,
        min: 0
    },
    paymentMethod: { 
        type: String, 
        enum: {
            values: ['Cash', 'Credit Card', 'QR Code'],
            message: 'วิธีการชำระเงินไม่ถูกต้อง'
        },
        default: 'Cash' 
    },
    status: { 
        type: String, 
        enum: {
            values: ['Completed', 'Cancelled'],
            message: 'สถานะการขายไม่ถูกต้อง'
        },
        default: 'Completed' 
    },
    notes: {
        type: String,
        trim: true
    },
    date: { 
        type: Date, 
        default: Date.now,
        index: true
    },
    createdAt: {
        type: Date,
        default: Date.now
    }
});

// Index for faster queries
SaleSchema.index({ date: -1 });
SaleSchema.index({ member: 1 });
SaleSchema.index({ employee: 1 });

// Method: Calculate total
SaleSchema.methods.calculateTotal = function() {
    this.subtotal = this.items.reduce((sum, item) => sum + (item.quantity * item.priceAtSale), 0);
    this.totalPrice = Math.max(0, this.subtotal - this.discount);
    return this.totalPrice;
};

// Static method: Get sales by date range
SaleSchema.statics.getSalesByDateRange = function(startDate, endDate) {
    return this.find({
        date: {
            $gte: startDate,
            $lte: endDate
        },
        status: 'Completed'
    }).populate('items.product').populate('member').populate('employee');
};

// Static method: Get total revenue
SaleSchema.statics.getTotalRevenue = function(startDate, endDate) {
    return this.aggregate([
        {
            $match: {
                date: { $gte: startDate, $lte: endDate },
                status: 'Completed'
            }
        },
        {
            $group: {
                _id: null,
                totalRevenue: { $sum: '$totalPrice' },
                totalSales: { $sum: 1 }
            }
        }
    ]);
};

module.exports = mongoose.model("Sale", SaleSchema);
