// Display order is also the order used for arrow keys and swipes.
export const rooms = {
  about: {name:'个人介绍', tabs:['关于我','联系方式'], focus:62, icon:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21v-1a6 5 0 0 1 6-5h4a6 5 0 0 1 6 5v1'},
  tech: {name:'技术能力', tabs:['技术栈','学习经历'], focus:74, dark:true, icon:'M7 6l-6 6 6 6m10-12 6 6-6 6M15 3 9 21'},
  work: {name:'项目作品', tabs:['作品展厅','设计手稿'], focus:65, icon:'m12 2 10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5'},
  life: {name:'个人生活', tabs:['音乐','篮球','电影','生活记录'], focus:49, icon:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0m4 0a7 7 0 0 1-7 7'},
  notes: {name:'个人思考', tabs:['个人观点','学习笔记','生活感悟'], focus:67, dark:true, icon:'m3 17 14-14a2 2 0 0 1 3 0l1 1a2 2 0 0 1 0 3L7 21H3zm12-12 4 4M3 21h16'},
  collection: {name:'我的收藏', tabs:['优质网站','开源项目','实用工具','喜欢的内容'], focus:48, icon:'M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-7-5z'}
};

// 短文是依据本次设计过程写的初稿。只使用公开的 GitHub 联系方式。
export const stories={
  about: [
    {title:'你好，我是毛昱翔', text:[
      '你也可以叫我 MAO。我喜欢写代码、打篮球，也会把听到的音乐、看过的电影和生活里的小事收集起来。',
      '如果你第一次来，可以先去「个人生活」听一张唱片，或者到「项目作品」看看这片草坡是怎么变成一个网站的。'
    ],inside:['life','去听唱片']},
    {title:'找到我',text:['我在 GitHub 上的名字是 mao034673-creator。这里可以看到我的公开项目和近况。'],link:['GitHub 个人主页','https://github.com/mao034673-creator']}
  ],
  tech:[
    {title:'这个网站用到了什么',text:[
      'HTML 和 CSS 负责房间里的文字、导航和不同尺寸屏幕上的布局。JavaScript 连接每个动作，记住你正在哪间房。',
      '玻璃柱用 WebGL 绘制。手指滑过屏幕时，两面的角度随之变化，松手后再慢慢停下。',
      '声音来自 Web Audio。唱片的每一个音、草坡上的风声和书房里的雨声，都在你的浏览器里生成。'
    ],inside:['work','看看项目模型']},
    {title:'从零搭起一座房间',text:[
      '做这个网站时，我先在图上试门的朝向、大小和视角。换成玻璃柱之后，多了一个问题：从外面看见的，怎么和走进去之后的房间对得上？',
      '现在首页和室内共用同一批视觉线索。唱片封面、手记和工作台既是入口的缩影，也是房间里可以操作的物件。'
    ],inside:['notes','翻阅设计随笔']}
  ],
  work:[
    {title:'个人网站',text:[
      '一片草地，一根玻璃柱，六间不同的房间。访客可以在草坡上选择一个入口，再走进相应的空间。',
      '我把首页做成展台上的微缩模型。转动它，可以换一个角度看玻璃的棱线和屋里的布置。'
    ],image:'work',link:['项目仓库','https://github.com/mao034673-creator/mao034673-creator.github.io']},
    {title:'从水面到草坡',image:'notes',text:[
      '最初的画面是一片星空下的浅海。六扇门环绕在视野里，每扇门都通往不同的时间和地点。',
      '后来我把六扇门收进一根玻璃柱。晴天的草坡留在原地，柱子里的世界跟着选择改变。'
    ],inside:['notes','去书房读手记']}
  ],
  life:[
    {title:'唱片架',text:['这里放着三段为这间房创作的合成旋律。点击唱片播放，用左右按钮换曲，也可以在进度条上选一段来听。']},
    {title:'球场上的节奏',text:['我喜欢篮球，尤其喜欢凯里·欧文。墙上的 11 号球衣和唱片封面上的篮筐，都是我给这项爱好留的位置。','回到房间，试着点一下靠在柜子旁的篮球。']},
    {title:'电影里的空间',text:['在最早的首页草图里，水面上立着一扇门。我想起《铃芽之旅》里推门的画面。一扇普通的门打开，另一边的光线却属于另一个世界。','这份反差后来留在了玻璃柱里。站在晴天的草坡上，也能看见一间下雨的书房。'],inside:['notes','走进雨夜书房']},
    {title:'一张草坡的照片',image:'meadow',text:['这是首页还没放上玻璃柱时的样子。天空留出了一大片蓝，草叶间有几朵很小的红花。','这张照片是我给这个网站留的第一张生活剪影。']}
  ],
  notes:[
    {title:'从一扇门到一根玻璃柱', kicker:'设计随笔',text:[
      '我最早想让人站在一片浅水中，面前是一扇打开的门。往左右看，还能瞥见另外两扇。门内是白昼，门外已经入夜。',
      '当房间增加到六间，我开始在意一件事。第一次来的朋友，要转过多少次身，才能找到想去的地方？',
      '于是有了现在的玻璃柱。你站在同一片草坡上，一次看一间房。那扇门留在了这本手记里。'
    ]},
    {title:'一块玻璃的两个面',kicker:'空间笔记',text:[
      '画方柱时，我先找出离视点最近的那条竖棱。它把画面分成一个窄面和一个宽面。',
      '转动时，窄面展开，宽面收拢。两面里的椅子和地板必须在棱线上接得起来。哪怕只差一点，房间也会变成两张各自独立的海报。'
    ]},
    {title:'给房间留一点声音',kicker:'生活片段',text:[
      '我喜欢雨落在窗上的声音。书桌上的灯只照亮一页纸，玻璃外的世界变得很远。',
      '在这里，雨声交给你决定。打开右上角的声音开关，坐一会儿再走。'
    ]}
  ]
};

// 每一行是一种收藏分类，每一项依次填写显示名称和公开链接。
export const shelf=[
  [['Awwwards','https://www.awwwards.com/'],['Scrolltide','https://www.scrolltide.co/templates'],['MotionSites','https://www.motionsites.ai/']],
  [['Three.js','https://github.com/mrdoob/three.js'],['Vite','https://github.com/vitejs/vite'],['Vue','https://github.com/vuejs/core']],
  [['Obsidian','https://obsidian.md/'],['GitHub','https://github.com/'],['Figma','https://www.figma.com/']],
  [['NBA','https://www.nba.com/'],['NOWNESS','https://www.nowness.com/'],['Tiny Desk','https://www.npr.org/series/tiny-desk-concerts/']]
];
