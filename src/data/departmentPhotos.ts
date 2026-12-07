import type { ZoneId } from './organization';

export interface DepartmentPhotoAsset {
  url: string;
  label: string;
  angle: 'front' | 'isometric' | 'overview';
}

export const MASTER_OVERVIEW_PHOTO: DepartmentPhotoAsset = {
  url: '/assets/aistudio/e921d60b-e265-47eb-97d9-22b7bab0f305_e4c3bb2f.jpeg',
  label: 'المنظور المعماري الشامل — شبكة الإدارات 3×3',
  angle: 'overview',
};

export const DEPARTMENT_PHOTOS: Record<ZoneId, DepartmentPhotoAsset[]> = {
  atrium: [
    MASTER_OVERVIEW_PHOTO,
  ],
  ceo: [
    {
      url: '/assets/aistudio/d2089121-2aed-4df9-8730-bd27d2137608_434dd409.jpeg',
      label: 'الواجهة الأمامية — مكتب المدير التنفيذي',
      angle: 'front',
    },
    {
      url: '/assets/aistudio/d6290748-e371-429f-814e-339f310d299a_35dd7591.jpeg',
      label: 'المنظور الإيزومتري — مكتب المدير التنفيذي',
      angle: 'isometric',
    },
  ],
  planning: [
    {
      url: '/assets/aistudio/715a59a4-01b3-4110-90fa-8cf1b7fb183c_254b4543.jpeg',
      label: 'الواجهة الأمامية — إدارة التخطيط ومؤشرات الأداء',
      angle: 'front',
    },
    {
      url: '/assets/aistudio/a09bbcd9-9655-42ac-8445-256cf4042394_e3e2faf5.jpeg',
      label: 'المنظور الإيزومتري — إدارة التخطيط ومؤشرات الأداء',
      angle: 'isometric',
    },
  ],
  financial: [
    {
      url: '/assets/aistudio/1c84816c-ab79-4255-94aa-d1d6ff41bb45_2b47c6ce.jpeg',
      label: 'الواجهة الأمامية — إدارة المعالجات والعمليات المالية',
      angle: 'front',
    },
    {
      url: '/assets/aistudio/cbc37940-eb51-445b-be6d-a2d53ef5324e_8680b0e8.jpeg',
      label: 'المنظور الإيزومتري — إدارة المعالجات المالية',
      angle: 'isometric',
    },
  ],
  quality: [
    {
      url: '/assets/aistudio/3ae7e85c-c27d-4ad2-b073-4c9eeebeafea_1bf641b3.jpeg',
      label: 'الواجهة الأمامية — إدارة الجودة والرقابة الداخلية',
      angle: 'front',
    },
    {
      url: '/assets/aistudio/f70a8208-e592-4d01-a812-0706366a1947_1e5163fb.jpeg',
      label: 'المنظور الإيزومتري — إدارة الجودة والرقابة الداخلية',
      angle: 'isometric',
    },
  ],
  legal: [
    {
      url: '/assets/aistudio/f4d7834e-3d03-472b-9e41-68b5431bc7fa_059152c3.jpeg',
      label: 'الواجهة الأمامية — إدارة المراجعة القانونية',
      angle: 'front',
    },
  ],
  cx: [
    {
      url: '/assets/aistudio/50bc6340-7a1c-4fae-9e99-8a3281a26636_6cd60417.jpeg',
      label: 'الواجهة الأمامية — إدارة تجربة العملاء والشكاوى',
      angle: 'front',
    },
    {
      url: '/assets/aistudio/870a4c1e-b84d-42b5-9b6a-2aba965d723e_a13454d5.jpeg',
      label: 'المنظور الإيزومتري — إدارة تجربة العملاء والشكاوى',
      angle: 'isometric',
    },
  ],
  analytics: [
    {
      url: '/assets/aistudio/a68915ea-6aec-4e58-b24c-ded24074ba44_2a12359c.jpeg',
      label: 'الواجهة الأمامية — إدارة تحليل المحافظ وجودة البيانات',
      angle: 'front',
    },
    {
      url: '/assets/aistudio/f3f65491-658a-4c79-ac6f-97ad2ee64696_ae813eb3.jpeg',
      label: 'المنظور الإيزومتري — جودة البيانات وتحليل المحافظ',
      angle: 'isometric',
    },
  ],
  tech_ai: [
    {
      url: '/assets/aistudio/555773f0-a4de-479e-b9dc-19c0f6046471_e9b25918.jpeg',
      label: 'الواجهة الأمامية — إدارة التقنية والذكاء الاصطناعي',
      angle: 'front',
    },
    {
      url: '/assets/aistudio/40ed05db-a054-48b0-9c19-51a896136e4f_600cc4b9.jpeg',
      label: 'المنظور الإيزومتري — إدارة التقنية والذكاء الاصطناعي',
      angle: 'isometric',
    },
  ],
  collections: [
    {
      url: '/assets/aistudio/c6cc9545-bc44-40da-ac29-e2424d4678f1_ac77dd22.jpeg',
      label: 'الواجهة الأمامية — إدارة التحصيل',
      angle: 'front',
    },
    {
      url: '/assets/aistudio/979aac2e-76a9-4db8-91f5-f45a4b3185f8_1dc70ace.jpeg',
      label: 'المنظور الإيزومتري — إدارة التحصيل',
      angle: 'isometric',
    },
  ],
};

export function getDepartmentPhotos(zoneId: ZoneId): DepartmentPhotoAsset[] {
  return DEPARTMENT_PHOTOS[zoneId] ?? [MASTER_OVERVIEW_PHOTO];
}
