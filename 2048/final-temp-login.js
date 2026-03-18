const express = require('express');

const app = express();
app.use(express.json());

// 模拟用户数据 - 明文密码用于测试
const users = [
    {
        id: '1',
        username: 'admin',
        password: '123456', // 明文密码
        role: 'admin',
        email: 'admin@xiaoyu.com',
        isVerified: true
    },
    {
        id: '2',
        username: 'landlord1',
        password: '123456', // 明文密码
        role: 'landlord',
        email: 'landlord1@xiaoyu.com',
        isVerified: true
    },
    {
        id: '3',
        username: 'tenant1',
        password: '123456', // 明文密码
        role: 'tenant',
        email: 'tenant1@xiaoyu.com',
        isVerified: true
    }
];

// 登录接口 - 明文密码比较
app.post('/api/auth/login', async (req, res) => {
    try {
        const { username, password, role } = req.body;
        
        console.log('登录请求:', { username, role });
        
        // 查找用户
        const user = users.find(u => u.username === username);
        
        if (!user) {
            return res.status(400).json({ message: '用户名或密码错误' });
        }
        
        // 验证角色
        if (user.role !== role) {
            return res.status(400).json({ message: '用户角色不匹配' });
        }
        
        // 验证密码（明文比较）
        if (user.password !== password) {
            return res.status(400).json({ message: '用户名或密码错误' });
        }
        
        // 生成 token
        const token = 'temp-token-' + Date.now() + '-' + Math.random();
        
        res.json({
            message: '登录成功',
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email,
                role: user.role,
                isVerified: user.isVerified
            }
        });
        
    } catch (error) {
        console.error('登录错误:', error);
        res.status(500).json({ message: '登录失败，请稍后重试' });
    }
});

// 其他必要的接口（模拟）
app.get('/api/properties/search', (req, res) => {
    const { location, distance, minPrice, maxPrice, rentType, rentPeriod } = req.query;
    
    console.log('搜索参数:', { location, distance, minPrice, maxPrice, rentType, rentPeriod });
    
    // 模拟搜索结果
    const mockProperties = [
        {
            id: '1',
            title: '阳光小区精装一居室',
            address: '北京市朝阳区阳光小区',
            price: 3500,
            rent_type: 'entire',
            rent_period: 'long',
            images: ['house1.jpg'],
            status: 'approved',
            landlord: { username: 'landlord1', phone: '13800138000' },
            created_at: new Date().toISOString()
        },
        {
            id: '2',
            title: '地铁附近合租单间',
            address: '北京市海淀区中关村',
            price: 1800,
            rent_type: 'shared',
            rent_period: 'long',
            images: ['house2.jpg'],
            status: 'approved',
            landlord: { username: 'landlord1', phone: '13800138001' },
            created_at: new Date().toISOString()
        }
    ];
    
    // 简单的过滤逻辑
    let filteredProperties = mockProperties;
    
    if (minPrice) {
        filteredProperties = filteredProperties.filter(p => p.price >= parseFloat(minPrice));
    }
    
    if (maxPrice) {
        filteredProperties = filteredProperties.filter(p => p.price <= parseFloat(maxPrice));
    }
    
    if (rentType) {
        filteredProperties = filteredProperties.filter(p => p.rent_type === rentType);
    }
    
    if (rentPeriod) {
        filteredProperties = filteredProperties.filter(p => p.rent_period === rentPeriod);
    }
    
    console.log('搜索结果数量:', filteredProperties.length);
    
    res.json(filteredProperties);
});

app.get('/api/properties/:id', (req, res) => {
    const { id } = req.params;
    
    const mockProperty = {
        id: id,
        title: '阳光小区精装一居室',
        address: '北京市朝阳区阳光小区3号楼',
        price: 3500,
        deposit: 3500,
        rent_type: 'entire',
        rent_period: 'long',
        payment_method: 'monthly',
        facilities: ['空调', '洗衣机', '冰箱', '热水器', 'WiFi'],
        nearby_transport: { subway: '5号线', bus: '多路公交' },
        independent_bathroom: true,
        independent_toilet: true,
        description: '精装修一居室，采光良好，交通便利，周边配套齐全。',
        images: ['house1.jpg', 'house2.jpg'],
        status: 'approved',
        landlord: { 
            username: 'landlord1', 
            phone: '13800138000',
            email: 'landlord1@xiaoyu.com',
            avatar: '/images/default-avatar.png'
        },
        created_at: new Date().toISOString()
    };
    
    res.json(mockProperty);
});

app.get('/api/users/:id', (req, res) => {
    const { id } = req.params;
    
    // 查找用户
    const user = users.find(u => u.id === id || u.username === id);
    
    if (!user) {
        return res.status(404).json({ message: '用户不存在' });
    }
    
    res.json({
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        phone: '13800138000', // 模拟电话
        avatar: '/images/default-avatar.png'
    });
});

app.get('/api/messages/stats', (req, res) => {
    res.json({ total: 0, unread: 0 });
});

app.post('/api/messages', (req, res) => {
    const { content, receiver_id, property_id } = req.body;
    
    console.log('发送消息:', { content, receiver_id, property_id });
    
    // 模拟发送消息成功
    res.json({
        message: '消息发送成功',
        data: {
            id: Date.now().toString(),
            content,
            receiver_id,
            property_id,
            sender_id: 'current-user-id',
            created_at: new Date().toISOString()
        }
    });
});

app.get('/api/messages', (req, res) => {
    res.json({
        messages: [],
        pagination: { currentPage: 1, totalPages: 0, total: 0, limit: 10 }
    });
});

app.get('/api/properties/stats', (req, res) => {
    res.json({ total: 2, pending: 0, approved: 2, rejected: 0, unreadMessages: 0 });
});

app.get('/api/admin/stats', (req, res) => {
    res.json({ totalUsers: 3, landlordCount: 1, tenantCount: 1, pendingProperties: 0, approvedProperties: 0, rejectedProperties: 0 });
});

app.get('/api/admin/users', (req, res) => {
    res.json({ 
        users: users.map(u => ({ id: u.id, username: u.username, email: u.email, role: u.role, is_verified: u.isVerified, created_at: new Date().toISOString() })),
        pagination: { currentPage: 1, totalPages: 1, total: 3, limit: 10 }
    });
});

app.get('/api/admin/properties', (req, res) => {
    res.json({ 
        properties: [],
        pagination: { currentPage: 1, totalPages: 0, total: 0, limit: 10 }
    });
});

app.get('/api/admin/announcements', (req, res) => {
    res.json({ 
        announcements: [],
        pagination: { currentPage: 1, totalPages: 0, total: 0, limit: 10 }
    });
});

// 静态文件服务
app.use(express.static('public'));

// 页面路由
app.get('/landlord-dashboard.html', (req, res) => {
    res.sendFile(__dirname + '/public/landlord-dashboard.html');
});

app.get('/admin-dashboard.html', (req, res) => {
    res.sendFile(__dirname + '/public/admin-dashboard.html');
});

app.get('/property-detail.html', (req, res) => {
    res.sendFile(__dirname + '/public/property-detail.html');
});

app.get('/register.html', (req, res) => {
    res.sendFile(__dirname + '/public/register.html');
});

app.get('/test-contact.html', (req, res) => {
    res.sendFile(__dirname + '/test-contact.html');
});

app.get('/debug-simple.html', (req, res) => {
    res.sendFile(__dirname + '/debug-simple.html');
});

app.get('/basic-test.html', (req, res) => {
    res.sendFile(__dirname + '/basic-test.html');
});

app.listen(3006, () => {
    console.log('🎉 完整功能测试服务器运行在端口 3006');
    console.log('📱 主页: http://localhost:3006');
    console.log('🧪 基础测试: http://localhost:3006/basic-test.html');
    console.log('🔍 简单调试: http://localhost:3006/debug-simple.html');
    console.log('👤 测试账号:');
    console.log('   管理员: admin / 123456 / admin');
    console.log('   房东: landlord1 / 123456 / landlord');
    console.log('   租客: tenant1 / 123456 / tenant');
    console.log('🔧 这个版本支持完整的前端功能测试');
});
