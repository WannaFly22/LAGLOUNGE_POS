const express = require('express');
const router = express.Router();
const bcrypt = require("bcryptjs");
const moment = require('moment');
const multer = require('multer');

// Database models
const Product = require('../models/products');
const Member = require('../models/members');
const Sale = require('../models/sales');
const Employee = require('../models/employees');

// Multer configuration for product images
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, './public/images/products')
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + ".jpg")
    }
});
const upload = multer({ storage: storage });

const title = "LAGLOUNGE POS System";

// --- Middlewares ---

// Middleware to inject user into all views
router.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    res.locals.error = req.session.error || null;
    res.locals.message = req.session.message || null;
    delete req.session.error;
    delete req.session.message;
    next();
});

// Middleware to check login
const checkAuth = (req, res, next) => {
    if (req.session.login && req.session.user) {
        next();
    } else {
        res.redirect('/login');
    }
};

// Middleware to check role (Access Control)
const checkRole = (role) => {
    return (req, res, next) => {
        if (req.session.user && req.session.user.role === role) {
            next();
        } else {
            req.session.error = `คุณไม่มีสิทธิ์เข้าถึงส่วนนี้ (เฉพาะ ${role} เท่านั้น)`;
            res.redirect('/dashboard');
        }
    };
};

// --- Home & Dashboard ---

router.get("/", async (req, res) => {
    try {
        const products = await Product.find({ status: 'In Stock' }).limit(8);
        res.render("index", { products, title });
    } catch (error) {
        res.status(500).render("404", { message: "Server Error: " + error.message });
    }
});

router.get("/dashboard", checkAuth, async (req, res) => {
    try {
        const [productCount, memberCount, employeeCount, saleCount] = await Promise.all([
            Product.countDocuments(),
            Member.countDocuments(),
            Employee.countDocuments(),
            Sale.countDocuments()
        ]);
        
        res.render("dashboard", { 
            title: "Dashboard",
            stats: {
                products: productCount,
                members: memberCount,
                employees: employeeCount,
                sales: saleCount
            }
        });
    } catch (error) {
        res.status(500).render("404", { message: "Dashboard Error: " + error.message });
    }
});

// --- Auth Routes ---

router.get("/login", (req, res) => {
    if (req.session.login) return res.redirect('/dashboard');
    res.render("login", { title: "เข้าสู่ระบบ" });
});

router.post("/login", async (req, res) => {
    const { email, password, type } = req.body;
    try {
        let user;
        if (type === 'employee') {
            user = await Employee.findOne({ username: email }).select("+password");
        } else {
            user = await Member.findOne({ email }).select("+password");
        }

        if (!user || !(await user.comparePassword(password))) {
            req.session.message = "ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง!";
            return res.redirect("/login");
        }

        req.session.user = {
            _id: user._id,
            username: user.username || user.name,
            role: user.role || 'Member',
            email: user.email
        };
        req.session.login = true;
        res.redirect("/dashboard");
    } catch (err) {
        req.session.message = "เกิดข้อผิดพลาดในการเข้าสู่ระบบ";
        res.redirect("/login");
    }
});

router.get("/logout", (req, res) => {
    req.session.destroy(() => {
        res.redirect("/login");
    });
});

// --- Employee Management (Owner Only) ---

router.get("/employees/manage", checkAuth, checkRole('Owner'), async (req, res) => {
    try {
        const employees = await Employee.find();
        res.render("employees/manage", { employees, title: "จัดการพนักงาน" });
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post("/employees/add", checkAuth, checkRole('Owner'), async (req, res) => {
    try {
        const { username, password, name, role, phone } = req.body;
        const newEmp = new Employee({ username, password, name, role, phone });
        await newEmp.save();
        res.redirect("/employees/manage");
    } catch (error) {
        req.session.error = "ไม่สามารถเพิ่มพนักงานได้: " + error.message;
        res.redirect("/employees/manage");
    }
});

// --- Member Management & Registration ---

router.get("/register", (req, res) => {
    res.render("register/regisindex", { title: "สมัครสมาชิก" });
});

router.post("/members/edit", checkAuth, checkRole('Owner'), async (req, res) => {
    try {
        const member = await Member.findById(req.body.id);
        if (!member) return res.status(404).send("ไม่พบสมาชิก");
        res.render("memberedit", { member, title: "แก้ไขข้อมูลสมาชิก" });
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.get("/members/delete/:id", checkAuth, checkRole('Owner'), async (req, res) => {
    try {
        await Member.findByIdAndDelete(req.params.id);
        res.redirect("/members");
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post("/members/update", checkAuth, checkRole('Owner'), async (req, res) => {
    try {
        const { id, name, email, phone, points } = req.body;
        await Member.findByIdAndUpdate(id, { 
            name, 
            email, 
            phone,
            points: parseInt(points) || 0
        });
        res.redirect("/members");
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post("/register", async (req, res) => {
    const { name, email, phone, password, confirmPassword } = req.body;
    if (password !== confirmPassword) {
        return res.render("register/regisindex", { error: "รหัสผ่านไม่ตรงกัน", title: "สมัครสมาชิก" });
    }
    try {
        const existingUser = await Member.findOne({ email });
        if (existingUser) {
            return res.render("register/regisindex", { error: "อีเมลนี้ถูกใช้งานแล้ว", title: "สมัครสมาชิก" });
        }
        const newMember = new Member({ name, email, phone, password });
        await newMember.save();
        req.session.message = "สมัครสมาชิกสำเร็จ! กรุณาเข้าสู่ระบบ";
        res.redirect("/login");
    } catch (error) {
        res.render("register/regisindex", { error: "เกิดข้อผิดพลาดในการสมัครสมาชิก", title: "สมัครสมาชิก" });
    }
});

router.get("/members", checkAuth, async (req, res) => {
    try {
        const members = await Member.find();
        res.render("members", { members, title: "จัดการสมาชิก" });
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post("/members/add", checkAuth, async (req, res) => {
    try {
        const { name, email, phone, password, address } = req.body;
        const newMember = new Member({ name, email, phone, password, address });
        await newMember.save();
        res.redirect("/members");
    } catch (error) {
        req.session.error = "ไม่สามารถเพิ่มสมาชิกได้: " + error.message;
        res.redirect("/members");
    }
});

// --- Product Management (Owner Only) ---

router.get('/manage', checkAuth, checkRole('Owner'), async (req, res) => {
    try {
        const products = await Product.find();
        res.render("manage", { products, title: "จัดการสินค้า" });
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.get('/addForm', checkAuth, checkRole('Owner'), (req, res) => {
    res.render("form", { title: "เพิ่มสินค้าใหม่" });
});

router.post('/insert', checkAuth, checkRole('Owner'), upload.single("image"), async (req, res) => {
    try {
        const newProduct = new Product({
            name: req.body.name,
            price: req.body.price,
            image: req.file ? req.file.filename : '',
            description: req.body.description,
            category: req.body.category,
            stock: req.body.stock,
            status: req.body.stock > 0 ? 'In Stock' : 'Out of Stock'
        });
        await newProduct.save();
        res.redirect('/manage');
    } catch (error) {
        req.session.error = "ไม่สามารถเพิ่มสินค้าได้: " + error.message;
        res.redirect('/manage');
    }
});

router.get('/delete/:id', checkAuth, checkRole('Owner'), async (req, res) => {
    try {
        await Product.findByIdAndDelete(req.params.id);
        res.redirect('/manage');
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post('/edit', checkAuth, checkRole('Owner'), async (req, res) => {
    try {
        const product = await Product.findById(req.body.id);
        if (!product) return res.status(404).send("ไม่พบสินค้า");
        res.render("formedit", { product, title: "แก้ไขข้อมูลสินค้า" });
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post('/update', checkAuth, checkRole('Owner'), upload.single("image"), async (req, res) => {
    try {
        const updateData = {
            name: req.body.name,
            price: req.body.price,
            description: req.body.description,
            category: req.body.category,
            stock: req.body.stock,
            status: req.body.stock > 0 ? 'In Stock' : 'Out of Stock'
        };
        if (req.file) updateData.image = req.file.filename;
        await Product.findByIdAndUpdate(req.body.id, updateData);
        res.redirect('/manage');
    } catch (error) {
        res.status(500).send(error.message);
    }
});

// --- POS & Sales ---

router.get("/sales/newnewsale", checkAuth, async (req, res) => {
    try {
        const products = await Product.find({ status: 'In Stock', stock: { $gt: 0 } });
        const members = await Member.find();
        res.render("sales/newnewsale", { products, members, title: "ขายสินค้า" });
    } catch (error) {
        res.status(500).send(error.message);
    }
});

router.post("/sales/insert", checkAuth, async (req, res) => {
    const { memberId, items, paymentMethod, discount } = req.body;
    try {
        let subtotal = 0;
        const saleItems = [];
        
        for (let item of items) {
            const product = await Product.findById(item.productId);
            if (!product || product.stock < item.quantity) {
                throw new Error(`สินค้า ${product ? product.name : 'Unknown'} มีสต็อกไม่พอ`);
            }
            const itemTotal = product.price * item.quantity;
            subtotal += itemTotal;
            saleItems.push({
                product: product._id,
                quantity: item.quantity,
                priceAtSale: product.price
            });
            product.stock -= item.quantity;
            if (product.stock === 0) product.status = 'Out of Stock';
            await product.save();
        }

        const totalDiscount = parseFloat(discount) || 0;
        const totalPrice = subtotal - totalDiscount;

        const newSale = new Sale({
            items: saleItems,
            member: memberId || null,
            employee: req.session.user._id,
            subtotal,
            discount: totalDiscount,
            totalPrice,
            paymentMethod
        });

        await newSale.save();
        
        if (memberId) {
            const member = await Member.findById(memberId);
            if (member) {
                member.points += Math.floor(totalPrice / 10);
                await member.save();
            }
        }

        res.json({ success: true, saleId: newSale._id });
    } catch (error) {
        res.status(400).json({ success: false, error: error.message });
    }
});

// --- Reports (Owner Only) ---

router.get("/sales/report", checkAuth, checkRole('Owner'), async (req, res) => {
    try {
        const { startDate, endDate, reportType } = req.query;
        let filter = {};
        if (startDate && endDate) {
            filter.date = { 
                $gte: moment(startDate).startOf('day').toDate(), 
                $lte: moment(endDate).endOf('day').toDate() 
            };
        }

        const sales = await Sale.find(filter)
            .populate("items.product")
            .populate("member")
            .populate("employee");

        let totalSales = sales.reduce((sum, sale) => sum + sale.totalPrice, 0);
        
        let productAnalysis = {};
        sales.forEach(sale => {
            sale.items.forEach(item => {
                if (item.product) {
                    const pName = item.product.name;
                    if (!productAnalysis[pName]) productAnalysis[pName] = { qty: 0, revenue: 0 };
                    productAnalysis[pName].qty += item.quantity;
                    productAnalysis[pName].revenue += (item.quantity * item.priceAtSale);
                }
            });
        });

        res.render("sales/report", { 
            sales, totalSales, productAnalysis,
            startDate, endDate, reportType, title: "รายงานการขาย" 
        });
    } catch (error) {
        res.status(500).send(error.message);
    }
});

// --- Detail Route (MUST BE LAST) ---

router.get('/:id', async (req, res)=> {
    try {
        const product = await Product.findById(req.params.id);
        if (!product) return res.status(404).render("404", { message: "ไม่พบสินค้า" });
        res.render("product", { product, title: "รายละเอียดสินค้า" }); 
    } catch (error) {
        res.status(404).render("404", { message: "ไม่พบสินค้า" });
    }
});

module.exports = router;