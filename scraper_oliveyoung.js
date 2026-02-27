const { chromium } = require('playwright');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

// Supabase 초기화
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_KEY;
const supabase = createClient(supabaseUrl, supabaseKey);

async function scrapeOliveYoungBest() {
    console.log('🚀 올리브영 베스트 상품 크롤링을 시작합니다...');

    // 브라우저 실행 (headless: false로 하면 브라우저 창이 뜨는 것을 볼 수 있습니다)
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
        userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    });
    const page = await context.newPage();

    try {
        // 올리브영 베스트 랭킹 페이지로 이동
        await page.goto('https://www.oliveyoung.co.kr/store/main/getBestList.do', {
            waitUntil: 'domcontentloaded',
            timeout: 60000
        });

        // 상품 정보가 그려질 때까지 대기
        await page.waitForSelector('.TabsConts .prd_info', { timeout: 30000 });

        // 상품 리스트업 (처음 10개만 테스트 수집)
        const products = await page.evaluate(() => {
            const items = Array.from(document.querySelectorAll('.TabsConts .prd_info'));
            const result = [];

            // 상위 10개만 추출
            for (let i = 0; i < Math.min(items.length, 10); i++) {
                const item = items[i];

                // 브랜드 및 상품명
                const brandNode = item.querySelector('.tx_brand');
                const nameNode = item.querySelector('.tx_name');
                const title = brandNode && nameNode ? `[${brandNode.innerText}] ${nameNode.innerText}` : '';

                // 가격 정보
                const priceNode = item.querySelector('.tx_cur .tx_num');
                const priceText = priceNode ? priceNode.innerText.replace(/[^0-9]/g, '') : '0';
                const originalPrice = parseInt(priceText, 10);

                // 제품 링크에서 고유 ID 추출
                const linkNode = item.querySelector('a');
                let productId = '';
                if (linkNode && linkNode.href) {
                    const url = new URL(linkNode.href);
                    productId = url.searchParams.get('goodsNo') || '';
                }

                // 이미지 URL 추출 (올리브영 이미지 태그 구조 고려)
                const imgNode = item.querySelector('img');
                const imageUrl = imgNode ? (imgNode.getAttribute('data-original') || imgNode.src) : '';

                if (title && originalPrice > 0 && productId) {
                    result.push({
                        source_platform: 'oliveyoung',
                        source_product_id: productId,
                        original_title: title,
                        original_price: originalPrice,
                        delivery_fee: 3000, // 기본 배송비 가정
                        original_image_url: imageUrl,
                        calculated_sell_price: Math.floor((originalPrice + 3000) * 1.24)
                    });
                }
            }
            return result;
        });

        console.log(`✅ 총 ${products.length}개의 상품 정보를 수집했습니다.`);

        if (products.length > 0) {
            console.log('💾 Supabase 테이블에 저장을 시작합니다...');
            let insertedCount = 0;
            let updatedCount = 0;

            for (const product of products) {
                // 이미 존재하는 상품인지 확인 (고유 ID와 플랫폼 기준)
                const { data: existingData } = await supabase
                    .from('products')
                    .select('id')
                    .eq('source_platform', product.source_platform)
                    .eq('source_product_id', product.source_product_id)
                    .single();

                if (existingData) {
                    // 존재하면 업데이트
                    await supabase
                        .from('products')
                        .update(product)
                        .eq('id', existingData.id);
                    updatedCount++;
                } else {
                    // 존재하지 않으면 새로 추가
                    await supabase
                        .from('products')
                        .insert([product]);
                    insertedCount++;
                }
            }
            console.log(`🎉 DB 저장 완료: 신규 등록 ${insertedCount}건, 업데이트 ${updatedCount}건`);
        }

    } catch (error) {
        console.error('❌ 크롤링 중 오류 발생:', error);
    } finally {
        await browser.close();
        console.log('🛑 크롤링 프로세스 종료');
    }
}

// 스크립트 단독 실행 시 작동하도록 설정
if (require.main === module) {
    scrapeOliveYoungBest();
}

module.exports = { scrapeOliveYoungBest };
