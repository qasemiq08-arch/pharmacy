const dotenv = require('dotenv');
const { Sequelize } = require('sequelize');
const { Product } = require('../models'); // Assuming models are exported from here

dotenv.config({ path: './config/config.env' });

const popularDrugs = [
  { name: 'آموکسی‌سیلین 500', description: 'کپسول آنتی‌بیوتیک', price: 120000, stock: 80, category: 'آنتی‌بیوتیک', supplier: 'تأمین‌کننده عمومی' },
  { name: 'پاراتامول 500', description: 'مسکن تب‌بر', price: 80000, stock: 150, category: 'مسکن', supplier: 'تأمین‌کننده عمومی' },
  { name: 'ایبوپروفن 400', description: 'ضدالتهاب غیر استروئیدی', price: 95000, stock: 120, category: 'ضدالتهاب', supplier: 'تأمین‌کننده عمومی' },
  { name: 'سفتریاکسون 1 گرم', description: 'آنتی‌بیوتیک تزریقی', price: 250000, stock: 60, category: 'آنتی‌بیوتیک', supplier: 'تأمین‌کننده عمومی' },
  { name: 'سلفکسین 500', description: 'آنتی‌بیوتیک خوراکی', price: 180000, stock: 70, category: 'آنتی‌بیوتیک', supplier: 'تأمین‌کننده عمومی' },
  { name: 'آزیترومایسین 250', description: 'آنتی‌بیوتیک ماکرولید', price: 210000, stock: 90, category: 'آنتی‌بیوتیک', supplier: 'تأمین‌کننده عمومی' },
  { name: 'کلوفارا 75', description: 'مسکن ضدالتهاب', price: 110000, stock: 100, category: 'ضدالتهاب', supplier: 'تأمین‌کننده عمومی' },
  { name: 'دیکلوفناک 50', description: 'مسکن و ضدالتهاب', price: 100000, stock: 140, category: 'ضدالتهاب', supplier: 'تأمین‌کننده عمومی' },
  { name: 'ناپروکسن 250', description: 'ضدالتهاب NSAID', price: 130000, stock: 80, category: 'ضدالتهاب', supplier: 'تأمین‌کننده عمومی' },
  { name: 'متفورمین 500', description: 'داروی دیابت خوراکی', price: 90000, stock: 160, category: 'دیابت', supplier: 'تأمین‌کننده عمومی' },
  { name: 'گلوکوفاژ 500', description: 'متفورمین برند', price: 120000, stock: 120, category: 'دیابت', supplier: 'تأمین‌کننده عمومی' },
  { name: 'گلیبنکلامید 5', description: 'داروی دیابت', price: 85000, stock: 100, category: 'دیابت', supplier: 'تأمین‌کننده عمومی' },
  { name: 'آتورواستاتین 20', description: 'کاهنده چربی خون', price: 170000, stock: 90, category: 'قلبی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'روسوواستاتین 10', description: 'کاهش LDL', price: 200000, stock: 80, category: 'قلبی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'آسپرین بچه 80', description: 'ضدپلاکت', price: 60000, stock: 200, category: 'قلبی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'اسپیرونولاکتون 25', description: 'دیورتیک نگه‌دارنده پتاسیم', price: 140000, stock: 70, category: 'قلبی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'فوروزماید 40', description: 'دیورتیک لوپ', price: 100000, stock: 100, category: 'قلبی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'آملودیپین 5', description: 'ضد فشار خون', price: 160000, stock: 90, category: 'قلبی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'لوزارتان 25', description: 'ضد فشار خون ARB', price: 150000, stock: 110, category: 'قلبی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'انالاپریل 10', description: 'ACE-I ضد فشار خون', price: 140000, stock: 100, category: 'قلبی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'اومپرازول 20', description: 'مهارکننده اسید معده', price: 120000, stock: 140, category: 'گوارشی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'رانیتیدین 150', description: 'کاهنده اسید معده', price: 90000, stock: 80, category: 'گوارشی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'پانتوپرازول 40', description: 'مهارکننده پمپ پروتون', price: 180000, stock: 70, category: 'گوارشی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'دومپریدون 10', description: 'ضد تهوع و ریفلاکس', price: 95000, stock: 100, category: 'گوارشی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'لوپرامید 2', description: 'ضد اسهال', price: 85000, stock: 120, category: 'گوارشی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'سالبوتامول اسپری', description: 'گشادکننده برونش', price: 220000, stock: 60, category: 'تنفسی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'بکلومتازون اسپری', description: 'کورتیکواستروئید استنشاقی', price: 260000, stock: 50, category: 'تنفسی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'سیتریزین 10', description: 'آنتی‌هیستامین', price: 90000, stock: 150, category: 'آلرژی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'لورازپام 1', description: 'آرام‌بخش کوتاه‌اثر', price: 300000, stock: 40, category: 'اعصاب', supplier: 'تأمین‌کننده عمومی' },
  { name: 'سرترالین 50', description: 'SSRI ضداسترس', price: 350000, stock: 50, category: 'اعصاب', supplier: 'تأمین‌کننده عمومی' },
  { name: 'سِپروفلوکساسین 500', description: 'آنتی‌بیوتیک فلوروکینولون', price: 200000, stock: 80, category: 'آنتی‌بیوتیک', supplier: 'تأمین‌کننده عمومی' },
  { name: 'کلاریترومایسین 500', description: 'آنتی‌بیوتیک ماکرولید', price: 230000, stock: 70, category: 'آنتی‌بیوتیک', supplier: 'تأمین‌کننده عمومی' },
  { name: 'نیتروگلیسیرین زیرزبانی', description: 'ضد آنژین', price: 180000, stock: 60, category: 'قلبی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'هیوسین 10', description: 'ضد اسپاسم', price: 95000, stock: 90, category: 'گوارشی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'بروفن شربت', description: 'شربت ضد درد کودکان', price: 130000, stock: 80, category: 'ضدالتهاب', supplier: 'تأمین‌کننده عمومی' },
  { name: 'قطره استامینوفن', description: 'مسکن کودکان', price: 90000, stock: 100, category: 'مسکن', supplier: 'تأمین‌کننده عمومی' },
  { name: 'آنتی‌هیستامین شربت', description: 'کاهش علائم آلرژی', price: 110000, stock: 90, category: 'آلرژی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'ویتامین D3 1000', description: 'مکمل ویتامین D', price: 150000, stock: 200, category: 'مکمل', supplier: 'تأمین‌کننده عمومی' },
  { name: 'ویتامین C 500', description: 'مکمل ویتامین C', price: 120000, stock: 200, category: 'مکمل', supplier: 'تأمین‌کننده عمومی' },
  { name: 'کلسیم+D3', description: 'مکمل استخوان', price: 180000, stock: 160, category: 'مکمل', supplier: 'تأمین‌کننده عمومی' },
  { name: 'زینک 25', description: 'مکمل عمومی', price: 140000, stock: 180, category: 'مکمل', supplier: 'تأمین‌کننده عمومی' },
  { name: 'فروس سولفات 325', description: 'مکمل آهن', price: 130000, stock: 150, category: 'مکمل', supplier: 'تأمین‌کننده عمومی' },
  { name: 'لووتیروکسین 50', description: 'هورمون تیروئید', price: 200000, stock: 70, category: 'غدد', supplier: 'تأمین‌کننده عمومی' },
  { name: 'ایزومپرازول 20', description: 'مهارکننده اسید', price: 170000, stock: 80, category: 'گوارشی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'کلداکس', description: 'ضد سرماخوردگی ترکیبی', price: 120000, stock: 150, category: 'سرماخوردگی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'سرماخوردگی بزرگسالان', description: 'فرمولاسیون ترکیبی', price: 130000, stock: 140, category: 'سرماخوردگی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'استامینوفن کدئین', description: 'مسکن ترکیبی', price: 160000, stock: 90, category: 'مسکن', supplier: 'تأمین‌کننده عمومی' },
  { name: 'ترامادول 50', description: 'مسکن نیمه مخدر', price: 280000, stock: 50, category: 'مسکن', supplier: 'تأمین‌کننده عمومی' },
  { name: 'سالبوتامول قرص', description: 'گشادکننده برونش خوراکی', price: 90000, stock: 80, category: 'تنفسی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'بتامتازون قرص', description: 'کورتیکواستروئید', price: 170000, stock: 60, category: 'ضدالتهاب', supplier: 'تأمین‌کننده عمومی' },
  { name: 'کلوبتازول پماد', description: 'کورتیکواستروئید موضعی', price: 200000, stock: 40, category: 'پوستی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'کلوتریمازول کرم', description: 'ضد قارچ پوستی', price: 120000, stock: 80, category: 'پوستی', supplier: 'تأمین‌کننده عمومی' },
  { name: 'نیتروفورانتوئین 100', description: 'آنتی‌بیوتیک مجاری ادراری', price: 180000, stock: 60, category: 'آنتی‌بیوتیک', supplier: 'تأمین‌کننده عمومی' },
];

async function run() {
  const sequelize = new Sequelize(process.env.POSTGRES_URL, {
    dialect: 'postgres',
    logging: false,
  });

  try {
    await sequelize.authenticate();
    console.log('Connection has been established successfully.');

    await Product.bulkCreate(popularDrugs, {
      updateOnDuplicate: ['name'], // Assuming 'name' is a unique key
    });

    console.log('Seeding completed.');
  } catch (err) {
    console.error('Seeding error:', err);
  } finally {
    await sequelize.close();
    process.exit(0);
  }
}

run();
