const express = require('express');
const fs = require('fs');
const path = require('path');
const cors = require('cors');
require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const app = express();
const port = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());

// Supabase Client Initialization
// 환경변수가 없으면 에러가 발생하지 않도록 단순히 null 처리 (개발 초기 대응)
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = (supabaseUrl && supabaseKey)
    ? createClient(supabaseUrl, supabaseKey)
    : null;

// Basic Health Check Route
app.get('/health', (req, res) => {
    res.json({
        status: 'OK',
        message: 'E-commerce automation backend is running.',
        supabaseConnected: !!supabase
    });
});

// 상품 목록 조회 API (프론트엔드 대시보드용)
app.get('/api/products', async (req, res) => {
    if (!supabase) {
        return res.status(500).json({ error: 'Supabase client is not initialized.' });
    }

    try {
        const { data, error } = await supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) throw error;

        res.json(data);
    } catch (error) {
        console.error('Error fetching products:', error);
        res.status(500).json({ error: error.message });
    }
});

// AI API 설정 조회 API
app.get('/api/settings', (req, res) => {
    res.json({
        aiApiKeyConfigured: !!process.env.AI_API_KEY
    });
});

// AI API 설정 저장 API
app.get('/api/settings/ai-key', (req, res) => {
    // 보안상 실제 키 값을 응답하지 않지만, 클라이언트에서 입력 여부를 확인하기 위함
    res.json({ hasKey: !!process.env.AI_API_KEY });
});

app.post('/api/settings/ai-key', (req, res) => {
    const { aiApiKey } = req.body;

    if (!aiApiKey) {
        return res.status(400).json({ error: 'AI API 키가 제공되지 않았습니다.' });
    }

    try {
        const envPath = path.join(__dirname, '.env');
        let envContent = '';

        if (fs.existsSync(envPath)) {
            envContent = fs.readFileSync(envPath, 'utf8');
        }

        // 기존 키가 있으면 업데이트, 없으면 추가
        if (envContent.includes('AI_API_KEY=')) {
            envContent = envContent.replace(/AI_API_KEY=(.*)/g, `AI_API_KEY=${aiApiKey}`);
        } else {
            envContent += `\nAI_API_KEY=${aiApiKey}\n`;
        }

        fs.writeFileSync(envPath, envContent, 'utf8');

        // 현재 실행 중인 프로세스의 환경 변수도 업데이트
        process.env.AI_API_KEY = aiApiKey;

        res.json({ message: 'AI API 키가 성공적으로 저장되었습니다.' });
    } catch (error) {
        console.error('Error saving API Key:', error);
        res.status(500).json({ error: '설정을 저장하는 중 오류가 발생했습니다.' });
    }
});

app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
    if (!supabase) {
        console.warn('⚠️ Supabase credentials are not set in .env file.');
    } else {
        console.log('✅ Supabase client initialized.');
    }
});
