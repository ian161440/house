const express = require('express');
const supabase = require('../config/supabase');
const { authenticateToken } = require('./auth-supabase');

const router = express.Router();

// 发送消息
router.post('/', authenticateToken, async (req, res) => {
    try {
        const { receiver, property, content } = req.body;
        const senderId = req.user.userId;
        
        // 验证必填字段
        if (!receiver || !content) {
            return res.status(400).json({ message: '接收者和消息内容不能为空' });
        }
        
        // 验证接收者是否存在
        const { data: receiverUser, error: receiverError } = await supabase
            .from('users')
            .select('id, username, role')
            .eq('id', receiver)
            .single();
        
        if (receiverError || !receiverUser) {
            return res.status(404).json({ message: '接收者不存在' });
        }
        
        // 如果指定了房源，验证房源是否存在
        let propertyDoc = null;
        if (property) {
            const { data: prop, error: propError } = await supabase
                .from('properties')
                .select('id, landlord_id, title')
                .eq('id', property)
                .single();
            
            if (propError || !prop) {
                return res.status(404).json({ message: '房源不存在' });
            }
            
            // 验证发送者权限：只有租客可以给房东发消息关于房源
            const { data: sender } = await supabase
                .from('users')
                .select('role')
                .eq('id', senderId)
                .single();
            
            if (sender.role === 'tenant' && prop.landlord_id !== receiver) {
                return res.status(403).json({ message: '只能给房源房东发送消息' });
            }
            
            propertyDoc = prop;
        }
        
        // 创建消息
        const { data: message, error } = await supabase
            .from('messages')
            .insert({
                sender_id: senderId,
                receiver_id: receiver,
                property_id: property,
                content: content.trim()
            })
            .select(`
                *,
                sender:sender_id (
                    username,
                    avatar
                )
            `)
            .single();
        
        if (error) {
            console.error('发送消息失败:', error);
            return res.status(500).json({ message: '发送失败，请稍后重试' });
        }
        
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
router.get('/', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const { page = 1, limit = 20 } = req.query;
        
        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        // 获取发送给我的消息
        const { data: messages, error, count } = await supabase
            .from('messages')
            .select(`
                *,
                sender:sender_id (
                    username,
                    avatar
                ),
                property:property_id (
                    title
                )
            `)
            .eq('receiver_id', userId)
            .order('created_at', { ascending: false })
            .range(offset, offset + parseInt(limit) - 1);
        
        if (error) {
            console.error('获取消息失败:', error);
            return res.status(500).json({ message: '获取失败，请稍后重试' });
        }
        
        // 获取未读消息数量
        const { count: unreadCount } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('receiver_id', userId)
            .eq('is_read', false);
        
        res.json({
            messages: messages || [],
            unreadCount: unreadCount || 0,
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
router.get('/conversation/:userId', authenticateToken, async (req, res) => {
    try {
        const currentUserId = req.user.userId;
        const otherUserId = req.params.userId;
        const { page = 1, limit = 50 } = req.query;
        
        const offset = (parseInt(page) - 1) * parseInt(limit);
        
        // 获取两个用户之间的所有消息
        const { data: messages, error } = await supabase
            .from('messages')
            .select(`
                *,
                sender:sender_id (
                    username,
                    avatar
                ),
                receiver:receiver_id (
                    username,
                    avatar
                ),
                property:property_id (
                    title
                )
            `)
            .or(`(sender_id.eq.${currentUserId},receiver_id.eq.${otherUserId}),sender_id.eq.${otherUserId},receiver_id.eq.${currentUserId}`)
            .order('created_at', { ascending: true })
            .range(offset, offset + parseInt(limit) - 1);
        
        if (error) {
            console.error('获取对话失败:', error);
            return res.status(500).json({ message: '获取失败，请稍后重试' });
        }
        
        // 标记发送给我的消息为已读
        await supabase
            .from('messages')
            .update({ is_read: true })
            .eq('sender_id', otherUserId)
            .eq('receiver_id', currentUserId)
            .eq('is_read', false);
        
        res.json({
            messages: messages || [],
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
router.put('/:id/read', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const messageId = req.params.id;
        
        // 获取消息信息
        const { data: message, error: fetchError } = await supabase
            .from('messages')
            .select('receiver_id')
            .eq('id', messageId)
            .single();
        
        if (fetchError || !message) {
            return res.status(404).json({ message: '消息不存在' });
        }
        
        // 只能标记发送给自己的消息
        if (message.receiver_id !== userId) {
            return res.status(403).json({ message: '没有权限操作该消息' });
        }
        
        // 更新消息状态
        const { error } = await supabase
            .from('messages')
            .update({ is_read: true })
            .eq('id', messageId);
        
        if (error) {
            console.error('标记消息失败:', error);
            return res.status(500).json({ message: '操作失败，请稍后重试' });
        }
        
        res.json({ message: '标记成功' });
    } catch (error) {
        console.error('标记消息失败:', error);
        res.status(500).json({ message: '操作失败，请稍后重试' });
    }
});

// 删除消息
router.delete('/:id', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        const messageId = req.params.id;
        
        // 获取消息信息
        const { data: message, error: fetchError } = await supabase
            .from('messages')
            .select('sender_id, receiver_id')
            .eq('id', messageId)
            .single();
        
        if (fetchError || !message) {
            return res.status(404).json({ message: '消息不存在' });
        }
        
        // 只能删除发送给自己或自己发送的消息
        if (message.receiver_id !== userId && message.sender_id !== userId) {
            return res.status(403).json({ message: '没有权限删除该消息' });
        }
        
        // 删除消息
        const { error } = await supabase
            .from('messages')
            .delete()
            .eq('id', messageId);
        
        if (error) {
            console.error('删除消息失败:', error);
            return res.status(500).json({ message: '删除失败，请稍后重试' });
        }
        
        res.json({ message: '删除成功' });
    } catch (error) {
        console.error('删除消息失败:', error);
        res.status(500).json({ message: '删除失败，请稍后重试' });
    }
});

// 获取未读消息数量
router.get('/unread/count', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        
        const { count } = await supabase
            .from('messages')
            .select('*', { count: 'exact', head: true })
            .eq('receiver_id', userId)
            .eq('is_read', false);
        
        res.json({ unreadCount: count || 0 });
    } catch (error) {
        console.error('获取未读消息数量失败:', error);
        res.status(500).json({ message: '获取失败，请稍后重试' });
    }
});

// 批量标记消息为已读
router.put('/read-all', authenticateToken, async (req, res) => {
    try {
        const userId = req.user.userId;
        
        const { error } = await supabase
            .from('messages')
            .update({ is_read: true })
            .eq('receiver_id', userId)
            .eq('is_read', false);
        
        if (error) {
            console.error('批量标记失败:', error);
            return res.status(500).json({ message: '操作失败，请稍后重试' });
        }
        
        res.json({ message: '全部标记为已读' });
    } catch (error) {
        console.error('批量标记失败:', error);
        res.status(500).json({ message: '操作失败，请稍后重试' });
    }
});

module.exports = router;
