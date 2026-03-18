const express = require('express');
const multer = require('multer');
const path = require('path');
const Property = require('../models/Property');
const User = require('../models/User');
const auth = require('./auth');

const router = express.Router();

// 配置文件上传
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, 'uploads/');
    },
    filename: function (req, file, cb) {
        cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname));
    }
});

const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 5 * 1024 * 1024 // 5MB限制
    },
    fileFilter: function (req, file, cb) {
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('只允许上传图片文件'));
        }
    }
});

// 搜索房源
router.get('/search', async (req, res) => {
    try {
        const {
            location,
            distance,
            minPrice,
            maxPrice,
            rentType,
            rentPeriod,
            page = 1,
            limit = 10
        } = req.query;
        
        // 构建查询条件
        const query = { status: 'approved' };
        
        // 价格范围
        if (minPrice || maxPrice) {
            query.price = {};
            if (minPrice) query.price.$gte = parseFloat(minPrice);
            if (maxPrice) query.price.$lte = parseFloat(maxPrice);
        }
        
        // 租房类型
        if (rentType) {
            query.rentType = rentType;
        }
        
        // 租期
        if (rentPeriod) {
            query.rentPeriod = rentPeriod;
        }
        
        // 地理位置搜索
        if (location && distance) {
            // 这里需要实现地理编码，将地址转换为坐标
            // 简化处理，使用文本匹配
            query['location.address'] = { $regex: location, $options: 'i' };
        }
        
        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        const properties = await Property.find(query)
            .populate('landlord', 'username avatar')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));
        
        const total = await Property.countDocuments(query);
        
        res.json({
            properties,
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil(total / parseInt(limit)),
                total,
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('搜索房源失败:', error);
        res.status(500).json({ message: '搜索失败，请稍后重试' });
    }
});

// 获取单个房源详情
router.get('/:id', async (req, res) => {
    try {
        const property = await Property.findById(req.params.id)
            .populate('landlord', 'username avatar phone email');
        
        if (!property) {
            return res.status(404).json({ message: '房源不存在' });
        }
        
        // 只有已审核的房源才能被查看（除了房东自己和管理员）
        if (property.status !== 'approved') {
            // 检查是否是房东本人或管理员
            const token = req.headers.authorization?.split(' ')[1];
            if (token) {
                try {
                    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key');
                    const user = await User.findById(decoded.userId);
                    if (!user || (user._id.toString() !== property.landlord._id.toString() && user.role !== 'admin')) {
                        return res.status(403).json({ message: '该房源暂未通过审核' });
                    }
                } catch (error) {
                    return res.status(403).json({ message: '该房源暂未通过审核' });
                }
            } else {
                return res.status(403).json({ message: '该房源暂未通过审核' });
            }
        }
        
        res.json(property);
    } catch (error) {
        console.error('获取房源详情失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 发布房源（需要房东权限）
router.post('/', auth.authenticateToken, upload.array('images', 10), async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user || user.role !== 'landlord') {
            return res.status(403).json({ message: '只有房东可以发布房源' });
        }
        
        const {
            title,
            address,
            price,
            deposit,
            rentType,
            rentPeriod,
            paymentMethod,
            description,
            facilities,
            nearbyTransport,
            independentBathroom,
            independentToilet,
            location
        } = req.body;
        
        // 处理上传的图片
        const images = req.files ? req.files.map(file => `/uploads/${file.filename}`) : [];
        
        // 创建房源
        const property = new Property({
            title,
            landlord: user._id,
            location: location || {
                type: 'Point',
                coordinates: [0, 0], // 默认坐标，实际应该通过地理编码获取
                address
            },
            price: parseFloat(price),
            deposit: parseFloat(deposit),
            rentType,
            rentPeriod,
            paymentMethod,
            facilities: facilities ? JSON.parse(facilities) : [],
            nearbyTransport: nearbyTransport ? JSON.parse(nearbyTransport) : [],
            independentBathroom: independentBathroom === 'true',
            independentToilet: independentToilet === 'true',
            description,
            images,
            status: 'pending' // 新房源默认待审核
        });
        
        await property.save();
        
        res.status(201).json({
            message: '房源发布成功，等待审核',
            property
        });
    } catch (error) {
        console.error('发布房源失败:', error);
        res.status(500).json({ message: '发布失败，请稍后重试' });
    }
});

// 获取我的房源（房东）
router.get('/my-properties', auth.authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user || user.role !== 'landlord') {
            return res.status(403).json({ message: '只有房东可以查看自己的房源' });
        }
        
        const properties = await Property.find({ landlord: user._id })
            .sort({ createdAt: -1 });
        
        res.json(properties);
    } catch (error) {
        console.error('获取房源失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 更新房源
router.put('/:id', auth.authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        const property = await Property.findById(req.params.id);
        
        if (!property) {
            return res.status(404).json({ message: '房源不存在' });
        }
        
        // 检查权限：只有房东本人或管理员可以修改
        if (user.role !== 'admin' && property.landlord.toString() !== user._id.toString()) {
            return res.status(403).json({ message: '没有权限修改该房源' });
        }
        
        const updates = req.body;
        
        // 如果是房东修改已审核通过的房源，需要重新审核
        if (user.role === 'landlord' && property.status === 'approved') {
            updates.status = 'pending';
        }
        
        Object.assign(property, updates);
        await property.save();
        
        res.json({
            message: '更新成功',
            property
        });
    } catch (error) {
        console.error('更新房源失败:', error);
        res.status(500).json({ message: '更新失败，请稍后重试' });
    }
});

// 删除房源
router.delete('/:id', auth.authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        const property = await Property.findById(req.params.id);
        
        if (!property) {
            return res.status(404).json({ message: '房源不存在' });
        }
        
        // 检查权限：只有房东本人或管理员可以删除
        if (user.role !== 'admin' && property.landlord.toString() !== user._id.toString()) {
            return res.status(403).json({ message: '没有权限删除该房源' });
        }
        
        await Property.findByIdAndDelete(req.params.id);
        
        res.json({ message: '删除成功' });
    } catch (error) {
        console.error('删除房源失败:', error);
        res.status(500).json({ message: '删除失败，请稍后重试' });
    }
});

// 获取房源统计信息（房东）
router.get('/stats', auth.authenticateToken, async (req, res) => {
    try {
        const user = await User.findById(req.user.userId);
        if (!user || user.role !== 'landlord') {
            return res.status(403).json({ message: '只有房东可以查看统计信息' });
        }
        
        const stats = await Property.aggregate([
            { $match: { landlord: user._id } },
            {
                $group: {
                    _id: null,
                    total: { $sum: 1 },
                    pending: {
                        $sum: { $cond: [{ $eq: ['$status', 'pending'] }, 1, 0] }
                    },
                    approved: {
                        $sum: { $cond: [{ $eq: ['$status', 'approved'] }, 1, 0] }
                    },
                    rejected: {
                        $sum: { $cond: [{ $eq: ['$status', 'rejected'] }, 1, 0] }
                    }
                }
            }
        ]);
        
        const result = stats[0] || {
            total: 0,
            pending: 0,
            approved: 0,
            rejected: 0
        };
        
        // 获取未读消息数量
        const Message = require('../models/Message');
        const unreadCount = await Message.countDocuments({
            receiver: user._id,
            isRead: false
        });
        
        result.unreadMessages = unreadCount;
        
        res.json(result);
    } catch (error) {
        console.error('获取统计信息失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

module.exports = router;
