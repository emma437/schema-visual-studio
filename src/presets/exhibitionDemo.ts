import { z } from 'zod'
import type { StudioPreset } from '@/core/types'

export const exhibitionRowSchema = z.object({
  id: z.string().min(1, '展品代碼不可為空'),
  title: z.string().min(1, '展品標題不可為空').max(40, '展品標題不可超過 40 字'),
  subtitle: z.string().min(2, '副標題至少需 2 個字').max(60, '副標題不可超過 60 字'),
  galleryZone: z.enum(['North Hall', 'Prism Wing', 'Sound Atrium'], {
    errorMap: () => ({ message: '展區必須為 North Hall / Prism Wing / Sound Atrium 之一' }),
  }),
  description: z.string().min(1, '導覽內文不可為空'),
  ctaLabel: z.string().min(2, '按鈕文字至少需 2 個字').max(16, '按鈕文字不可超過 16 字'),
})

export type ExhibitionRow = z.infer<typeof exhibitionRowSchema>

export const exhibitionDemoPreset: StudioPreset<typeof exhibitionRowSchema> = {
  id: 'exhibition-guide',
  name: '藝廊導覽範例 (Exhibition Guide)',
  description: '虛構當代藝術特展行動導覽設定，示範標題跨頁共用與展區列舉驗證。',
  schema: exhibitionRowSchema,
  fields: [
    {
      key: 'id',
      csvHeader: '展品代碼/id',
      label: '展品代碼',
      description: '唯一識別碼，用於匯出 JSON 與內部索引。',
      required: true,
      bindings: [
        {
          pageId: 'home',
          pageLabel: '首頁列表',
          slotId: 'home-banner-badge',
          slotLabel: '精選標籤代碼',
        },
      ],
    },
    {
      key: 'title',
      csvHeader: '展品標題/title',
      label: '展品主標題',
      description: '同時顯示於首頁卡片標題與詳情頁頂部標題列。',
      required: true,
      bindings: [
        {
          pageId: 'home',
          pageLabel: '首頁列表',
          slotId: 'home-card-title',
          slotLabel: '首頁卡片主標題',
        },
        {
          pageId: 'detail',
          pageLabel: '展品詳情頁',
          slotId: 'detail-header-title',
          slotLabel: '詳情頁頂部標題',
        },
      ],
    },
    {
      key: 'subtitle',
      csvHeader: '副標題/subtitle',
      label: '展品副標題',
      description: '顯示於首頁卡片次要說明與橫幅摘要。',
      required: true,
      bindings: [
        {
          pageId: 'home',
          pageLabel: '首頁列表',
          slotId: 'home-card-subtitle',
          slotLabel: '首頁卡片副標題',
        },
        {
          pageId: 'detail',
          pageLabel: '展品詳情頁',
          slotId: 'detail-banner-title',
          slotLabel: '詳情頁引言橫幅',
        },
      ],
    },
    {
      key: 'galleryZone',
      csvHeader: '展區/galleryZone',
      label: '所屬展區',
      description: '僅允許 North Hall、Prism Wing、Sound Atrium。',
      required: true,
      bindings: [
        {
          pageId: 'detail',
          pageLabel: '展品詳情頁',
          slotId: 'detail-banner-badge',
          slotLabel: '詳情頁展區徽章',
        },
      ],
    },
    {
      key: 'description',
      csvHeader: '導覽內文/description',
      label: '語音與文字導覽內文',
      description: '顯示於展品詳情頁主要閱讀區域，建議 20–120 字。',
      required: true,
      bindings: [
        {
          pageId: 'detail',
          pageLabel: '展品詳情頁',
          slotId: 'detail-body-copy',
          slotLabel: '詳情頁導覽段落',
        },
      ],
    },
    {
      key: 'ctaLabel',
      csvHeader: '按鈕文字/ctaLabel',
      label: '底部行動按鈕',
      description: '詳情頁底部互動按鈕文字（如「開始語音導覽」）。',
      required: true,
      bindings: [
        {
          pageId: 'detail',
          pageLabel: '展品詳情頁',
          slotId: 'detail-action-btn',
          slotLabel: '詳情頁底部主按鈕',
        },
      ],
    },
  ],
  pages: [
    {
      id: 'home',
      title: '首頁列表',
      blocks: [
        { type: 'header', slotId: 'home-header', fieldKey: 'title' },
        { type: 'banner', slotId: 'home-banner-badge', fieldKey: 'subtitle', badgeKey: 'id' },
        { type: 'card', slotId: 'home-card-title', titleKey: 'title', subtitleKey: 'subtitle' },
      ],
    },
    {
      id: 'detail',
      title: '展品詳情頁',
      blocks: [
        { type: 'header', slotId: 'detail-header-title', fieldKey: 'title' },
        {
          type: 'banner',
          slotId: 'detail-banner-title',
          fieldKey: 'subtitle',
          badgeKey: 'galleryZone',
        },
        { type: 'bodyText', slotId: 'detail-body-copy', fieldKey: 'description' },
        { type: 'actionButton', slotId: 'detail-action-btn', labelKey: 'ctaLabel' },
      ],
    },
  ],
  sampleValidCsv: [
    '展品代碼/id,展品標題/title,副標題/subtitle,展區/galleryZone,導覽內文/description,按鈕文字/ctaLabel',
    'EX-01,極光折射立方體,以三稜鏡與慢速光束構築的沉浸空間,Prism Wing,作品透過九組懸吊光學玻璃將自然光分解為緩慢移動的色帶，邀請觀眾從不同角度體驗光影節奏。,播放語音導覽',
    'EX-02,回聲地平線,低頻聲波與水面漣漪的即時共鳴裝置,Sound Atrium,當觀眾靠近淺水池邊緣時，感測器會將腳步節奏轉化為溫潤的低頻音場，在水面形成幾何波紋。,查看空間座標',
  ].join('\n'),
  sampleInvalidCsv: [
    '展品代碼/id,展品標題/title,副標題/subtitle,展區/galleryZone,導覽內文/description,按鈕文字/ctaLabel',
    'EX-01,,短,Unknown Zone,,這段按鈕文字故意超過十六個字元長度限制',
  ].join('\n'),
  toExportJson: (rows, baseConfig) => ({
    ...baseConfig,
    preset: 'exhibition-guide',
    schemaVersion: '1.0.0',
    exhibits: rows,
  }),
}
