// test-api.js
import { testAllAPIs } from './src/services/api.js';

// اجرای تست‌ها
async function runTests() {
  console.log('🚀 شروع تست API‌های iCMMS');
  console.log('='.repeat(50));
  
  try {
    const results = await testAllAPIs();
    
    console.log('\n' + '='.repeat(50));
    console.log('📊 گزارش نهایی تست:');
    console.log(`✅ ${results.success} از ${results.total} تست موفق`);
    
    if (results.failed > 0) {
      console.log(`\n❌ تست‌های ناموفق:`);
      results.details
        .filter(item => item.status === '❌ خطا')
        .forEach(item => {
          console.log(`  - ${item.name}: ${item.error}`);
        });
    }
    
    // نمایش جزئیات
    console.log('\n📋 جزئیات تست‌ها:');
    results.details.forEach(item => {
      console.log(`  ${item.status} ${item.name}`);
    });
    
  } catch (error) {
    console.error('❌ خطا در اجرای تست:', error);
  }
}

// اگر مستقیم اجرا شود
if (typeof window !== 'undefined') {
  // در مرورگر، یک دکمه اضافه کن
  document.addEventListener('DOMContentLoaded', () => {
    const btn = document.createElement('button');
    btn.textContent = 'تست API‌ها';
    btn.style.position = 'fixed';
    btn.style.bottom = '20px';
    btn.style.right = '20px';
    btn.style.zIndex = '9999';
    btn.style.padding = '10px 20px';
    btn.style.backgroundColor = '#007bff';
    btn.style.color = 'white';
    btn.style.border = 'none';
    btn.style.borderRadius = '5px';
    btn.style.cursor = 'pointer';
    
    btn.onclick = runTests;
    document.body.appendChild(btn);
    
    console.log('✅ دکمه تست API اضافه شد. روی دکمه در پایین سمت راست کلیک کنید.');
  });
}

// اکسپورت برای استفاده در کنسول
export { runTests };