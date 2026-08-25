const express = require('express');
const session = require('express-session');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static('public'));

// Configure Session Middleware
app.use(session({
    secret: 'uds-super-secret-key',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 3600000 } // 1 hour session
}));

// Mock Database Users
const users = [
    { username: 'admin', password: 'admin123', role: 'admin' },
    { username: 'driver', password: 'driver123', role: 'employee' }
];

let orders = [];

// Authorization Middleware
function requireRole(roles) {
    return (req, res, next) => {
        if (!req.session.user) {
            return res.redirect('/login.html');
        }
        if (roles.includes(req.session.user.role)) {
            next();
        } else {
            res.status(403).send('<h2>403 Access Denied: You do not have permission to view this page.</h2><a href="/login.html">Back to Login</a>');
        }
    };
}

// Login Route
app.post('/api/login', (req, res) => {
    const { username, password } = req.body;
    const user = users.find(u => u.username === username && u.password === password);
    
    if (user) {
        req.session.user = { username: user.username, role: user.role };
        res.json({ message: 'Login successful', role: user.role });
    } else {
        res.status(401).json({ message: 'Invalid username or password' });
    }
});

// Logout Route
app.get('/api/logout', (req, res) => {
    req.session.destroy();
    res.redirect('/login.html');
});

// Protected Page Routes
app.get('/admin', requireRole(['admin']), (req, res) => {
    res.sendFile(path.join(__dirname, 'protected', 'admin.html'));
});

app.get('/employee', requireRole(['admin', 'employee']), (req, res) => {
    res.sendFile(path.join(__dirname, 'protected', 'employee.html'));
});

// Orders API Routes
app.get('/api/orders', (req, res) => {
    res.json(orders);
});

app.post('/api/orders', (req, res) => {
    const newOrder = {
        id: Date.now(),
        pickup: req.body.pickup,
        recipient: req.body.recipient,
        phone: req.body.phone,
        status: 'Pending'
    };
    orders.push(newOrder);
    res.json({ message: 'Order created successfully', order: newOrder });
});

app.post('/api/orders/update', requireRole(['admin', 'employee']), (req, res) => {
    const { id, status } = req.body;
    const order = orders.find(o => o.id === id);
    if (order) {
        order.status = status;
        res.json({ message: `Order updated to: ${status}` });
    } else {
        res.status(404).json({ message: 'Order not found' });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
