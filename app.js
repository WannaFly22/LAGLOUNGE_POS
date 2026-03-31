const express = require('express');
const app = express();
const path = require('path');
const connectDB = require("./config/db");
const myRouter = require('./routes/myrouter');
const session = require("express-session");

// View Engine Setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'ejs');

// Middleware: Body Parser
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Middleware: Session Configuration
app.use(session({
    secret: process.env.SESSION_SECRET || "mysecretkey",
    resave: false,
    saveUninitialized: true,
    cookie: { 
        maxAge: 3600000, // 1 hour
        secure: false,
        httpOnly: true
    }
}));

// Middleware: Make user and messages available to all views
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    res.locals.error = req.session.error || null;
    res.locals.message = req.session.message || null;
    res.locals.old = req.session.old || {};
    delete req.session.error;
    delete req.session.message;
    delete req.session.old;
    next();
});

// Middleware: Static Files
app.use(express.static(path.join(__dirname, 'public')));

// Routes
app.use(myRouter);

// 404 Error Handler
app.use((req, res) => {
    res.status(404).render('404', { 
        message: 'ไม่พบหน้าที่คุณค้นหา (404 Not Found)',
        title: 'Error 404'
    });
});

// Global Error Handler
app.use((err, req, res, next) => {
    console.error('🔴 Server Error:', err);
    res.status(err.status || 500).render('404', { 
        message: 'เกิดข้อผิดพลาดในเซิร์ฟเวอร์ (500 Internal Server Error)',
        title: 'Error 500'
    });
});

// Start Server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
    console.log(`\n✅ LAGLOUNGE POS System Running`);
    console.log(`🚀 Server started at http://localhost:${PORT}`);
    console.log(`📝 Default Credentials:`);
    console.log(`   Owner: admin / admin123`);
    console.log(`   Staff: staff / staff123`);
    console.log(`   Member: somchai@gameshop.com / member123\n`);
});

module.exports = app;
