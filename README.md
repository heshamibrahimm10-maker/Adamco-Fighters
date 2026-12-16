# Adamco Fighters — HR System

نظام HR لفريق الموارد البشرية في Adamco Pharm: Recruitment (Jobs · Phone interviews · Interview week · MAP · Database)، Personnel، Org Chart، OD، Performance، L&D، Payroll، Forms، Reports.

يشتغل على أي موبايل أو لابتوب. الداتا محفوظة في Supabase، وكل موظف بيدخل بإيميله.

## التشغيل لأول مرة (حوالي 15 دقيقة)

### 1) Supabase
1. اعمل حساب على https://supabase.com واعمل **New project** (اختار Region قريبة: Frankfurt مثلاً).
2. من **SQL Editor** افتح ملف `supabase/setup.sql`، الصق محتواه كله، واضغط **Run**.
3. من **Project Settings → API** خد:
   - `Project URL`
   - `anon public key`
4. من **Authentication → URL Configuration** حط لينك الموقع (من الخطوة 3) في **Site URL**.

### 2) ملف الإعدادات
افتح `config.js` وحط القيمتين:
```js
window.ADAMCO_CONFIG={supabaseUrl:"https://xxxx.supabase.co",supabaseAnonKey:"eyJ..."};
```
> الـ anon key مصمم إنه يبقى public. اللي بيحمي الداتا هو الصلاحيات (RLS) اللي في setup.sql.

### 3) GitHub Pages
1. اعمل Repository جديد على GitHub (يفضل **Private** لو عندك خطة بتسمح بـ Pages للـ private).
2. ارفع كل الملفات اللي في الفولدر ده (index.html في أول الـ repo).
3. **Settings → Pages → Branch: main / root → Save**.
4. بعد دقيقة هيظهر اللينك: `https://USERNAME.github.io/REPO/`

### 4) أول دخول
- ادخل بـ `hesham.ibrahim@adamcopharm.com` واعمل **Create account**. الإيميل ده بياخد صلاحية Admin لوحده.
- من **Files & imports → Backup → Restore** ارفع ملف `Adamco Fighters backup.json` (بيتبعت لوحده، **متحطوش في GitHub**).
- كل واحد في الفريق يعمل Create account بإيميله. لو اسمه أو إيميله زي اللي في خطة فريق HR (من الـ HR Org Chart) بياخد صلاحياته أوتوماتيك أول ما تفتح السيستم، وغير كده تديله صلاحيته من **Team & access**.
- الصلاحيات: **Admin** (كل حاجة + إدارة الصلاحيات) · **View all** (يشوف كل حاجة ومايعدلش) · أو أقسام بعينها، والشخص الواحد ممكن ياخد أكتر من قسم: Talent Acquisition، Personnel، Payroll، OD، Org Chart، Performance، L&D.
- لو كنت شغلت `setup.sql` قبل كده، شغله تاني مرة واحدة (آمن) عشان يحدّث نظام الصلاحيات.

## ملاحظة عن الكود
السيستم مكتوب HTML + JavaScript (مش Python)، وده اللي بيشتغل على GitHub Pages مباشرة من غير سيرفر. الداتا في Supabase.

## اللينكات العامة
- **Application link:** من Recruitment → Jobs → Apply link. المرشح يملأ الفورم ويرفق الـ CV من موبايله، ويوصل في Recruitment → Applications.
- **Exit interview:** من ملف الموظف → Exit interview form → Copy link.
- كل الفورمز: `form.html`

## ملاحظات أمان
- متحطش أي ملف فيه داتا موظفين (Excel / backup) جوه الـ repo.
- الرقم القومي والعناوين والمرتبات مش متحملين في السيستم.
