const express = require('express');
const Message = require('../models/Message');
const Property = require('../models/Property');
const User = require('../models/User');
const auth = require('./auth');

const router = express.Router();

// 发送消息
router.post('/', auth.authenticateToken, async (req, res) => {
    try {
        const { receiver, property, content } = req.body;
        const senderId = req.user.userId;
        
        // 验证必填字段
        if (!receiver || !content) {
            return res.status(400).json({ message: '接收者和消息内容不能为空' });
        }
        
        // 验证接收者是否存在
        const receiverUser = await User.findById(receiver);
        if (!receiverUser) {
            return res.status(404).json({ message: '接收者不存在' });
        }
        
        // 如果指定了房源，验证房源是否存在
        let propertyDoc = null;
        if (property) {
            propertyDoc = await Property.findById(property);
            if (!propertyDoc) {
                return res.status(404).json({ message: '房源不存在' });
            }
            
            // 验证发送者权限：只有租客可以给房东发消息关于房源
            const sender = await User.findById(senderId);
            if (sender.role === 'tenant' && propertyDoc.landlord.toString() !== receiver) {
                return res.status(403).json({ message: '只能给房源房东发送消息' });
            }
        }
        
        // 创建消息
        const message = new Message({
            sender: senderId,
            receiver,
            property,
            content: content.trim()
        });
        
        await message.save();
        
        // 填充发送者信息
        await message.populate('sender', 'username avatar');
        
        res.status(201).json({
            message: '消息发送成功',
            data: message
        });
    } catch (error) {
        console.error('发送消息失败:', error);
        res.status(500).json({ message: '发送失败，请稍后重试' });
    }
});

// 获取我的消息列表
router.get('/', auth.authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const { page = 1, limit = 20 } = req.query;
        
        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        // 获取发送给我的消息
        const messages = await Message.find({ receiver: userId })
            .populate('sender', 'username avatar')
            .populate('property', 'title')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));
        
        // 获取未读消息数量
        const unreadCount = await Message.countDocuments({
            receiver: userId,
            isRead: false
        });
        
        res.json({
            messages,
            unreadCount,
            pagination: {
                currentPage: parseInt(page),
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('获取消息失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 获取与特定用户的对话
router.get('/conversation/:userId', auth.authenticateToken, async (req, res) => {
    try {
        const currentUserId = req.user.userId;
        const otherUserId = req.params.userId;
        const { page = 1, limit = 50 } = req.query;
        
        const skip = (parseInt(page) - 1) * parseInt(limit);
        
        // 获取两个用户之间的所有消息
        const messages = await Message.find({
            $or: [
                { sender: currentUserId, receiver: otherUserId },
                { sender: otherUserId, receiver: currentUserId }
            ]
        })
            .populate('sender', 'username avatar')
            .populate('receiver', 'username avatar')
            .populate('property', 'title')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(parseInt(limit));
        
        // 标记发送给我的消息为已读
        await Message.updateMany(
            { sender: otherUserId, receiver: currentUserId, isRead: false },
            { isRead: true }
        );
        
        res.json({
            messages: messages.reverse(), // 按时间正序显示
            pagination: {
                currentPage: parseInt(page),
                limit: parseInt(limit)
            }
        });
    } catch (error) {
        console.error('获取对话失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 标记消息为已读
router.put('/:id/read', auth.authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const messageId = req.params.id;
        
        const message = await Message.findById(messageId);
        if (!message) {
            return res.status(404).json({ message: '消息不存在' });
        }
        
        // 只能标记发送给自己的消息
        if (message.receiver.toString() !== userId) {
            return res.status(403).json({ message: '没有权限操作该消息' });
        }
        
        message.isRead = true;
        await message.save();
        
        res.json({ message: '标记成功' });
    } catch (error) {
        console.error('标记消息失败:', error);
        res.status(500).json({ message: '操作失败，请稍后重试' });
    }
});

// 删除消息
router.delete('/:id', auth.authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const messageId = req.params.id;
        
        const message = await Message.findById(messageId);
        if (!message) {
            return res.status(404).json({ message: '消息不存在' });
        }
        
        // 只能删除发送给自己或自己发送的消息
        if (message.receiver.toString() !== userId && message.sender.toString() !== userId) {
            return res.status(403).json({ message: '没有权限删除该消息' });
        }
        
        await Message.findByIdAndDelete(messageId);
        
        res.json({ message: '删除成功' });
    } catch (error) {
        console.error('删除消息失败:', error);
        res.status(500).json({ message: '删除失败，请稍后重试' });
    }
});

// 获取未读消息数量
router.get('/unread/count', auth.authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        
        const unreadCount = await Message.countDocuments({
            receiver: userId,
            isRead: false
        });
        
        res.json({ unreadCount });
    } catch (error) {
        console.error('获取未读消息数量失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 批量标记消息为已读
router.put('/read-all', auth.authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        
        await Message.updateMany(
            { receiver: userId, isRead: false },
            { isRead: true }
        );
        
        res.json({ message: '全部标记为已读' });
    } catch (error) {
        console.error('批量标记失败:', error);
        res.status(500).json({ message: '操作失败，请稍后重试' });
    }
});

module.exports = router;
