import { z } from 'zod'
import type { StudioPreset } from '@/core/types'

export const storyChapterSchema = z.object({
  chapterCode: z.string().regex(/^CH-\d{2}$/, '章節代碼格式需為 CH-01 ~ CH-99'),
  chapterTitle: z.string().min(1, '章節標題不可為空').max(36, '章節標題不可超過 36 字'),
  moodTag: z.enum(['Mystery', 'Calm', 'Climax'], {
    errorMap: () => ({ message: '氛圍標籤必須為 Mystery / Calm / Climax 之一' }),
  }),
  narrative: z.string().min(1, '劇情內文不可為空'),
  choiceText: z.string().min(2, '選項文字至少需 2 個字').max(20, '選項文字不可超過 20 字'),
})

export type StoryChapterRow = z.infer<typeof storyChapterSchema>

export const storyDemoPreset: StudioPreset<typeof storyChapterSchema> = {
  id: 'interactive-story',
  name: '互動章節範例 (Interactive Story)',
  description: '虛構科幻互動小說章節設定，展示零改核心程式碼即可切換完整業務 Schema。',
  schema: storyChapterSchema,
  fields: [
    {
      key: 'chapterCode',
      csvHeader: '章節代碼/chapterCode',
      label: '章節代碼',
      description: '格式須符合 CH-01、CH-02 等兩位數編號。',
      required: true,
      bindings: [
        {
          pageId: 'chapters',
          pageLabel: '章節目錄頁',
          slotId: 'chapters-banner-code',
          slotLabel: '目錄徽章編號',
        },
      ],
    },
    {
      key: 'chapterTitle',
      csvHeader: '章節標題/chapterTitle',
      label: '章節標題',
      description: '共用顯示於章節目錄卡片與閱讀器頂部導覽列。',
      required: true,
      bindings: [
        {
          pageId: 'chapters',
          pageLabel: '章節目錄頁',
          slotId: 'chapters-card-title',
          slotLabel: '目錄卡片標題',
        },
        {
          pageId: 'reader',
          pageLabel: '劇情閱讀頁',
          slotId: 'reader-header-title',
          slotLabel: '閱讀頁頂部標題',
        },
      ],
    },
    {
      key: 'moodTag',
      csvHeader: '氛圍標籤/moodTag',
      label: '場景氛圍標籤',
      description: '控制背景音效與色調（Mystery / Calm / Climax）。',
      required: true,
      bindings: [
        {
          pageId: 'reader',
          pageLabel: '劇情閱讀頁',
          slotId: 'reader-mood-banner',
          slotLabel: '閱讀頁氛圍徽章',
        },
      ],
    },
    {
      key: 'narrative',
      csvHeader: '劇情內文/narrative',
      label: '章節劇情內文',
      description: '顯示於閱讀頁主體文字區。',
      required: true,
      bindings: [
        {
          pageId: 'reader',
          pageLabel: '劇情閱讀頁',
          slotId: 'reader-body-text',
          slotLabel: '閱讀頁劇情內文',
        },
      ],
    },
    {
      key: 'choiceText',
      csvHeader: '行動選項/choiceText',
      label: '玩家行動按鈕',
      description: '閱讀頁底部的劇情分支按鈕文案。',
      required: true,
      bindings: [
        {
          pageId: 'reader',
          pageLabel: '劇情閱讀頁',
          slotId: 'reader-choice-btn',
          slotLabel: '劇情分支按鈕',
        },
      ],
    },
  ],
  pages: [
    {
      id: 'chapters',
      title: '章節目錄頁',
      blocks: [
        { type: 'header', slotId: 'chapters-header', fieldKey: 'chapterTitle' },
        {
          type: 'banner',
          slotId: 'chapters-banner-code',
          fieldKey: 'chapterTitle',
          badgeKey: 'chapterCode',
        },
        {
          type: 'card',
          slotId: 'chapters-card-title',
          titleKey: 'chapterTitle',
          subtitleKey: 'moodTag',
        },
      ],
    },
    {
      id: 'reader',
      title: '劇情閱讀頁',
      blocks: [
        { type: 'header', slotId: 'reader-header-title', fieldKey: 'chapterTitle' },
        {
          type: 'banner',
          slotId: 'reader-mood-banner',
          fieldKey: 'chapterTitle',
          badgeKey: 'moodTag',
        },
        { type: 'bodyText', slotId: 'reader-body-text', fieldKey: 'narrative' },
        { type: 'actionButton', slotId: 'reader-choice-btn', labelKey: 'choiceText' },
      ],
    },
  ],
  sampleValidCsv: [
    '章節代碼/chapterCode,章節標題/chapterTitle,氛圍標籤/moodTag,劇情內文/narrative,行動選項/choiceText',
    'CH-01,軌道觀測站的無聲訊號,Mystery,凌晨三點十七分，星圖終端機收到一段來自休眠衛星的周期性脈衝，頻率與十年前的探勘紀錄完全一致。,解碼訊號來源',
    'CH-02,玻璃溫室裡的星塵紀錄,Calm,穿過靜謐的植物艙，管理員在舊日誌中找到了記錄著軌道偏移數據的銅製晶片。,開啟日誌檔案',
  ].join('\n'),
  sampleInvalidCsv: [
    '章節代碼/chapterCode,章節標題/chapterTitle,氛圍標籤/moodTag,劇情內文/narrative,行動選項/choiceText',
    'INVALID-1,,Unknown,,這是一個過長且超過二十字限制的劇情分支按鈕選項',
  ].join('\n'),
  toExportJson: (rows, baseConfig) => ({
    ...baseConfig,
    preset: 'interactive-story',
    schemaVersion: '1.0.0',
    chapters: rows,
  }),
}
