const express = require('express');
const multer = require('multer');
const path = require('path');
const supabase = require('../config/supabase');
const { authenticateToken } = require('./auth-supabase');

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
        let query = supabase
            .from('properties')
            .select(`
                *,
                landlord:landlord_id (
                    username,
                    avatar
                )
            `)
            .eq('status', 'approved');
        
        // 价格范围
        if (minPrice || maxPrice) {
            if (minPrice && maxPrice) {
                query = query.gte('price', parseFloat(minPrice)).lte('price', parseFloat(maxPrice));
            } else if (minPrice) {
                query = query.gte('price', parseFloat(minPrice));
            } else if (maxPrice) {
                query = query.lte('price', parseFloat(maxPrice));
            }
        }
        
        // 租房类型
        if (rentType) {
            query = query.eq('rent_type', rentType);
        }
        
        // 租期
        if (rentPeriod) {
            query = query.eq('rent_period', rentPeriod);
        }
        
        // 地理位置搜索（简化处理，使用文本匹配）
        if (location) {
            query = query.ilike('address', `%${location}%`);
        }
        
        // 分页
        const offset = (parseInt(page) - 1) * parseInt(limit);
        query = query.range(offset, offset + parseInt(limit) - 1).order('created_at', { ascending: false });
        
        const { data: properties, error, count } = await query;
        
        if (error) {
            console.error('搜索房源失败:', error);
            return res.status(500).json({ message: '搜索失败，请稍后重试' });
        }
        
        res.json({
            properties: properties || [],
            pagination: {
                currentPage: parseInt(page),
                totalPages: Math.ceil((count || 0) / parseInt(limit)),
                total: count || 0,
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
        const { data: property, error } = await supabase
            .from('properties')
            .select(`
                *,
                landlord:landlord_id (
                    username,
                    avatar,
                    phone,
                    email
                )
            `)
            .eq('id', req.params.id)
            .single();
        
        if (error || !property) {
            return res.status(404).json({ message: '房源不存在' });
        }
        
        // 只有已审核的房源才能被查看（除了房东自己和管理员）
        if (property.status !== 'approved') {
            // 检查是否是房东本人或管理员
            const token = req.headers.authorization?.split(' ')[1];
            if (token) {
                try {
                    const jwt = require('jsonwebtoken');
                    const JWT_SECRET = process.env.JWT_SECRET || 'your-secret-key';
                    const decoded = jwt.verify(token, JWT_SECRET);
                    
                    const { data: user } = await supabase
                        .from('users')
                        .select('role')
                        .eq('id', decoded.userId)
                        .single();
                    
                    if (!user || (user.role !== 'admin' && user.id !== property.landlord_id)) {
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
router.post('/', authenticateToken, upload.array('images', 10), async (req, res) => {
    try {
        // 检查用户角色
        const { data: user } = await supabase
            .from('users')
            .select('role')
            .eq('id', req.user.userId)
            .single();
        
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
        const { data: property, error } = await supabase
            .from('properties')
            .insert({
                title,
                landlord_id: req.user.userId,
                address,
                location: location ? `POINT(${location.lng} ${location.lat})` : null,
                price: parseFloat(price),
                deposit: parseFloat(deposit),
                rent_type: rentType,
                rent_period: rentPeriod,
                payment_method: paymentMethod,
                facilities: facilities ? JSON.parse(facilities) : [],
                nearby_transport: nearbyTransport ? JSON.parse(nearbyTransport) : null,
                independent_bathroom: independentBathroom === 'true',
                independent_toilet: independentToilet === 'true',
                description,
                images,
                status: 'pending' // 新房源默认待审核
            })
            .select()
            .single();
        
        if (error) {
            console.error('发布房源失败:', error);
            return res.status(500).json({ message: '发布失败，请稍后重试' });
        }
        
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
router.get('/my-properties', authenticateToken, async (req, res) => {
    try {
        // 检查用户角色
        const { data: user } = await supabase
            .from('users')
            .select('role')
            .eq('id', req.user.userId)
            .single();
        
        if (!user || user.role !== 'landlord') {
            return res.status(403).json({ message: '只有房东可以查看自己的房源' });
        }
        
        const { data: properties, error } = await supabase
            .from('properties')
            .select('*')
            .eq('landlord_id', req.user.userId)
            .order('created_at', { ascending: false });
        
        if (error) {
            console.error('获取房源失败:', error);
            return res.status(500).json({ message: '获取失败，请稍后重试' });
        }
        
        res.json(properties || []);
    } catch (error) {
        console.error('获取房源失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 更新房源
router.put('/:id', authenticateToken, async (req, res) => {
    try {
        // 检查用户角色和房源权限
        const { data: user } = await supabase
            .from('users')
            .select('role')
            .eq('id', req.user.userId)
            .single();
        
        const { data: property } = await supabase
            .from('properties')
            .select('landlord_id, status')
            .eq('id', req.params.id)
            .single();
        
        if (!property) {
            return res.status(404).json({ message: '房源不存在' });
        }
        
        // 检查权限：只有房东本人或管理员可以修改
        if (user.role !== 'admin' && property.landlord_id !== req.user.userId) {
            return res.status(403).json({ message: '没有权限修改该房源' });
        }
        
        const updates = req.body;
        
        // 如果是房东修改已审核通过的房源，需要重新审核
        if (user.role === 'landlord' && property.status === 'approved') {
            updates.status = 'pending';
        }
        
        const { data: updatedProperty, error } = await supabase
            .from('properties')
            .update(updates)
            .eq('id', req.params.id)
            .select()
            .single();
        
        if (error) {
            console.error('更新房源失败:', error);
            return res.status(500).json({ message: '更新失败，请稍后重试' });
        }
        
        res.json({
            message: '更新成功',
            property: updatedProperty
        });
    } catch (error) {
        console.error('更新房源失败:', error);
        res.status(500).json({ message: '更新失败，请稍后重试' });
    }
});

// 删除房源
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        // 检查用户角色和房源权限
        const { data: user } = await supabase
            .from('users')
            .select('role')
            .eq('id', req.user.userId)
            .single();
        
        const { data: property } = await supabase
            .from('properties')
            .select('landlord_id')
            .eq('id', req.params.id)
            .single();
        
        if (!property) {
            return res.status(404).json({ message: '房源不存在' });
        }
        
        // 检查权限：只有房东本人或管理员可以删除
        if (user.role !== 'admin' && property.landlord_id !== req.user.userId) {
            return res.status(403).json({ message: '没有权限删除该房源' });
        }
        
        const { error } = await supabase
            .from('properties')
            .delete()
            .eq('id', req.params.id);
        
        if (error) {
            console.error('删除房源失败:', error);
            return res.status(500).json({ message: '删除失败，请稍后重试' });
        }
        
        res.json({ message: '删除成功' });
    } catch (error) {
        console.error('删除房源失败:', error);
        res.status(500).json({ message: '删除失败，请稍后重试' });
    }
});

// 获取房源统计信息（房东）
router.get('/stats', authenticateToken, async (req, res) => {
    try {
        // 检查用户角色
        const { data: user } = await supabase
            .from('users')
            .select('role')
            .eq('id', req.user.userId)
            .single();
        
        if (!user || user.role !== 'landlord') {
            return res.status(403).json({ message: '只有房东可以查看统计信息' });
        }
        
        // 获取房源统计
        const { data: stats } = await supabase
            .from('properties')
            .select('status')
            .eq('landlord_id', req.user.userId);
        
        const result = {
            total: stats.length,
            pending: stats.filter(p => p.status === 'pending').length,
            approved: stats.filter(p => p.status === 'approved').length,
            rejected: stats.filter(p => p.status === 'rejected').length
        };
        
        // 获取未读消息数量
        const { count: unreadCount } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('receiver_id', req.user.userId)
            .eq('is_read', false);
        
        result.unreadMessages = unreadCount || 0;
        
        res.json(result);
    } catch (error) {
        console.error('获取统计信息失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

module.exports = router;
