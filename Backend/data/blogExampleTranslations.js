import { initialBlogExamples } from './blogExamples.js';

// Existing example records also benefit from these translations, without a DB migration.
const variants = [
  {
    en: {
      title: 'Free courses in Djibouti: limited places, register now!',
      description: 'An example announcement for free courses for young people in Djibouti in office tools, accounting and management.',
      body: 'Example article — dates, places and conditions must be confirmed by the centre.\n\nAL-HAKIM CENTER presents courses in office tools (Word, Excel, PowerPoint and Access), accounting (Excel and Sage 100), management and communication.\n\nInterested in taking part? Complete the pre-registration form on the website. Our team will explain the conditions and availability. Pre-registration does not guarantee a place.\n\nIllustrative image.',
    },
    ar: {
      title: 'دورات مجانية في جيبوتي: الأماكن محدودة، سجّل الآن!',
      description: 'مثال لإعلان عن دورات مجانية لشباب جيبوتي في البرامج المكتبية والمحاسبة والإدارة.',
      body: 'مقال تجريبي — يجب تأكيد التواريخ والأماكن والشروط لدى المركز.\n\nيقدم مركز الحكيم دورات في البرامج المكتبية (Word وExcel وPowerPoint وAccess)، والمحاسبة (Excel وSage 100)، والإدارة والتواصل.\n\nهل ترغب في المشاركة؟ املأ استمارة التسجيل الأولي على الموقع. سيطلعك فريق المركز على الشروط والأماكن المتاحة. التسجيل الأولي لا يضمن مقعداً.\n\nصورة توضيحية.',
    },
  },
  {
    en: {
      title: 'Free training: developing the skills of young people in Djibouti',
      description: 'Students, recent graduates and job seekers: an example initiative focused on office, accounting and professional skills.',
      body: 'Example article — adapt and confirm this content before any official announcement.\n\nThe proposed aim is to make practical skills more accessible to young people in Djibouti. Programmes cover office tools, accounting and management.\n\nLearning Word and Excel, discovering Sage 100 or improving communication: each learning path can be presented here with its objectives and conditions.\n\nContact the centre to find out about the programmes and participation requirements.\n\nIllustrative image.',
    },
    ar: {
      title: 'تدريب مجاني: تطوير مهارات الشباب في جيبوتي',
      description: 'طلاب وخريجون جدد وباحثون عن عمل: مثال لمبادرة لتطوير المهارات المكتبية والمحاسبية والمهنية.',
      body: 'مقال تجريبي — يجب تكييف هذا المحتوى وتأكيده قبل أي إعلان رسمي.\n\nالهدف المقترح هو تسهيل اكتساب شباب جيبوتي للمهارات العملية. تشمل البرامج الأدوات المكتبية والمحاسبة والإدارة.\n\nتعلّم Word وExcel، أو اكتشف Sage 100، أو حسّن مهارات التواصل: يمكن عرض كل مسار هنا مع أهدافه وشروطه.\n\nتواصل مع المركز لمعرفة البرامج المتاحة وشروط المشاركة.\n\nصورة توضيحية.',
    },
  },
  {
    en: {
      title: 'Appointment of Ms Mako Mohamed Bouh as Director General of AL-HAKIM CENTER',
      description: 'An example institutional announcement presenting Ms Mako Mohamed Bouh as the centre’s Director General.',
      body: 'Example article based on the supplied announcement — subject to validation by the centre.\n\nThis publication presents Ms Mako Mohamed Bouh as Director General of AL-HAKIM CENTER.\n\nThe administration can add an official message, the appointment date and an authorised portrait here.\n\nYou can edit this text and add the photograph under Administration → Blog.',
    },
    ar: {
      title: 'تعيين السيدة ماكو محمد بوح مديرة عامة لمركز الحكيم',
      description: 'مثال لخبر مؤسسي يقدم السيدة ماكو محمد بوح في منصب المديرة العامة للمركز.',
      body: 'مقال تجريبي أُعد انطلاقاً من الإعلان المقدّم — يخضع لاعتماد المركز.\n\nيقدم هذا المنشور السيدة ماكو محمد بوح في منصب المديرة العامة لمركز الحكيم.\n\nيمكن للإدارة إكمال الإعلان برسالة رسمية وتاريخ تولّي المهام وصورة معتمدة للمديرة.\n\nيمكنك تعديل النص وإضافة الصورة من الإدارة ← المدونة.',
    },
  },
];
export const blogExampleTranslations = initialBlogExamples.flatMap((article, index) =>
  ['title', 'description', 'body'].map(key => [article[key], variants[index].en[key], variants[index].ar[key]]));
