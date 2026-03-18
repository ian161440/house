const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    throw new Error('缺少 Supabase 配置：SUPABASE_URL 和 SUPABASE_SERVICE_KEY 必须设置');
}

// 创建 Supabase 客户端（使用服务密钥，有管理员权限）
const supabase = createClient(supabaseUrl, supabaseServiceKey);

module.exports = supabase;
