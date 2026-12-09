import { contactEmail } from '../lib/contact'

export type Lang = 'en' | 'zh'

export type ProductDetailCopy = {
  kicker: string
  title: string
  lead: string
  heroAlt: string
  specsTitle: string
  specs: [string, string][]
  howTitle: string
  howSteps: [string, string][]
  forTitle: string
  forItems: [string, string][]
  ctaLead: string
}

export type Copy = {
  nav: [string, string, string, string, string]
  navHome: [string, string, string, string, string, string]
  navTry: string
  navOverview: string
  navBasic: string
  navPro: string
  descProduct: string
  navHighlights: string
  teamKicker: string
  teamTitle: string
  teamLead: string
  descCases: string
  language: string
  mode: string
  light: string
  dark: string
  product: string
  cases: string
  heroKicker: string
  heroA: string
  heroB: string
  discover: string
  enter: string
  productKicker: string
  productTitle: string
  productLead: string
  productFlow: [[string, string], [string, string], [string, string]]
  productHwTitle: string
  productHwBody: string
  productSwTitle: string
  productSwBody: string
  productAlcoaTitle: string
  productAlcoaBody: string
  productSecureTitle: string
  productSecureBody: string
  features: [[string, string], [string, string], [string, string]]
  caseKicker: string
  caseTitle: string
  caseLead: string
  original: string
  altered: string
  result: string
  continuity: string
  caseMetricLabel: string
  caseMetricValue: string
  caseMapCaption: string
  caseLocalizeTitle: string
  caseLocalizeBody: string
  caseVerifyTitle: string
  caseVerifySteps: [string, string, string]
  caseStudiesLabel: string
  partnerKicker: string
  partnerTitle: string
  partnerLead: string
  partners: [[string, string, string], [string, string, string], [string, string, string]]
  contact: string
  contactHint: string
  planKicker: string
  planTitle: string
  planLead: string
  plans: [
    [string, string, string, string, string],
    [string, string, string, string, string],
    [string, string, string, string, string],
  ]
  companyKicker: string
  companyLine: string
  companyLead: string
  companyBody: string
  aboutKicker: string
  aboutTitle: string
  aboutBody: string
  aboutTeamTitle: string
  aboutTeamBody: string
  aboutFocus: [[string, string], [string, string], [string, string]]
  promise: string
  promiseBody: string
  footer: string
  scroll: string
  principles: [string, string, string]
  footerTag: string
  copyright: string
  ctaPrimary: string
  ctaTalk: string
  ctaPilot: string
  ctaDownload: string
  ctaSeeProduct: string
  ctaSeeVerify: string
  ctaSeeDev: string
  ctaSeePartner: string
  ctaSeeIntroduce: string
  ctaVerifyImage: string
  ctaLearnBasic: string
  ctaLearnPro: string
  ctaLearnApp: string
  ctaDownloadMac: string
  ctaDownloadWin: string
  moduleBasic: {
    kicker: string
    title: string
    body: string
    meta: string
    visual: string
  }
  modulePro: {
    kicker: string
    title: string
    body: string
    meta: string
    visual: string
  }
  moduleApp: {
    title: string
    body: string
    meta: string
  }
  verifyKicker: string
  verifyTitle: string
  verifyLead: string
  verifyImageTitle: string
  verifyImageHint: string
  verifyImageDrop: string
  verifyImageSub: string
  verifyManifestTitle: string
  verifyManifestHint: string
  verifyManifestDrop: string
  verifyManifestSub: string
  verifyClear: string
  verifyRun: string
  verifyRunning: string
  verifyNeedImage: string
  verifyStatusAttested: string
  verifyStatusNotAttested: string
  verifyStatusMismatch: string
  verifyStatusDemo: string
  verifyMsgAttested: string
  verifyMsgNotAttested: string
  verifyMsgMismatch: string
  verifyHashLabel: string
  verifyManifestHashLabel: string
  verifySignerLabel: string
  verifyTimeLabel: string
  verifyAlgoLabel: string
  verifyFileLabel: string
  verifyDownloadCert: string
  verifyDemoNote: string
  verifyCtaLearn: string
  verifyCertTitle: string
  verifyCertFooter: string
  verifyCardImage: string
  verifyCardManifest: string
  verifyExplainer: string
  verifyTrySample: string
  verifyLoadingSample: string
  verifyStatusTampered: string
  verifyMsgTampered: string
  verifyDownloadPdf: string
  verifyGeneratingPdf: string
  verifyDimensionsLabel: string
  verifyManifestIdLabel: string
  verifyMatchLabel: string
  verifyMatchYes: string
  verifyMatchNo: string
  verifyReplace: string
  verifyResultTitle: string
  verifyNoManifestNote: string
  verifyStatusUnreadable: string
  verifyMsgUnreadable: string
  verifyMsgLsbAttested: string
  verifyMsgLsbTampered: string
  verifyMethodLabel: string
  verifyMethodLsb: string
  verifyMethodManifest: string
  verifyMethodNone: string
  verifySigLabel: string
  verifySigValid: string
  verifySigInvalid: string
  verifyBadBlocksLabel: string
  verifyTamperMapLabel: string
  verifyLsbPreview: string
  verifySampleLsb: string
  verifySampleTampered: string
  verifySampleManifest: string
  verifyDownloadReport: string
  verifyNoMark: string
  detailBasic: ProductDetailCopy
  detailPro: ProductDetailCopy
}



export const copy: Record<Lang, Copy> = {
  en: {
    nav: ['Introduce', 'Features', 'Partnership', 'Development Plan', 'About Us'],
    navHome: ['Introduce', 'Product', 'Cases', 'Partnership', 'Development', 'About'],
    language: 'Language',
    mode: 'Mode',
    light: 'Light',
    dark: 'Dark',
    product: 'Product',
    cases: 'Case Studies',
    heroKicker: 'Scientific image integrity · attested at capture',
    heroA: 'Born in the lens.',
    heroB: 'Proven beyond the frame.',
    discover: 'Discover SITAS',
    enter: 'Enter',
    productKicker: 'Product system',
    productTitle: 'Integrity starts at the instrument.',
    productLead:
      'Image reuse, splicing, and selective enhancement can be difficult to assess from screenshots or ordinary metadata. SITAS pairs microscope eyepiece hardware with software that preserves the original file and carries its integrity record from capture to publication.',
    productFlow: [
      ['Capture', 'Acquire the image through the microscope eyepiece and create a record at the point of capture.'],
      ['Attest', 'Save the signed manifest alongside the untouched image as a separate file.'],
      ['Verify', 'Compare the submitted file with its reference and flag mismatches for review.'],
    ],
    productHwTitle: 'Hardware path',
    productHwBody: 'Eyepiece-mounted capture hardware designed to fit microscope workflows.',
    productSwTitle: 'Software path',
    productSwBody:
      'The Companion pairs the original image with its .sitas.json manifest. On the web, the workspace compares the file hash locally and displays reported signature and time fields.',
    productAlcoaTitle: 'ALCOA+ Original',
    productAlcoaBody:
      'Keeping the captured file intact supports the Original principle. Preserve the file and its separate record together for later review.',
    productSecureTitle: 'Secure element path',
    productSecureBody:
      'Capture software uses software-managed keys. Hardware-bound keys and secure-element integration are on the roadmap.',
    features: [
      ['Attest', 'The detached manifest records the SHA-256 content hash, ECDSA P-256 signature, and capture context. RFC 3161 trusted timestamps are optional.'],
      ['Localize', 'With corresponding block fingerprints, an integrity mismatch can be narrowed to regions for review.'],
      ['Verify', 'Recompute the file hash offline and compare it with the supplied manifest. Confirming a signer requires a trusted public key. Detached signatures and timestamp tokens require separate verification.'],
    ],
    caseKicker: 'Evidence, examined',
    caseTitle: 'From mismatch to review.',
    caseLead: 'Compare two versions of a demo image and see how block fingerprints help direct an integrity review.',
    original: 'REFERENCE SAMPLE / MATCH',
    altered: 'EDITED SAMPLE / MISMATCH',
    result: 'Edited regions flagged',
    continuity: 'Demo sample · block comparison',
    caseMetricLabel: 'Fingerprint block',
    caseMetricValue: '32×32 px',
    caseMapCaption: 'Differing blocks in this sample',
    caseLocalizeTitle: 'Read the difference map',
    caseLocalizeBody:
      'With the corresponding block fingerprints, highlights show where the image differs from its reference. File changes, re-encoding, and pairing the wrong reference can all produce a mismatch.',
    caseVerifyTitle: 'Review the result',
    caseVerifySteps: ['Load a demo sample in Try SITAS and check the result.', 'Use the difference map to guide a review of the original records.', 'A match confirms consistency with the reference. Scientific findings and questions of misconduct require independent review.'],
    caseStudiesLabel: 'Case Studies',
    partnerKicker: 'Stronger science, together',
    partnerTitle: 'Built for the research ecosystem.',
    partnerLead:
      'SITAS is most powerful when labs, publishers, and instrument makers share one provenance language — from eyepiece to peer review.',
    partners: [
      [
        'Research Institutions',
        'Establish trustworthy provenance from the laboratory bench.',
        'Policy-ready audit trails, ALCOA+ Original support, and offline verify for regulated and academic labs.',
      ],
      [
        'Academic Publishers',
        'Add a verifiable integrity layer to image review.',
        'Machine-checkable manifests alongside submissions — fewer false positives than visual inspection alone.',
      ],
      [
        'Microscope Partners',
        'Integrate attestation into existing imaging systems.',
        'Eyepiece and OEM paths that add capture-time signing without rewriting acquisition software stacks.',
      ],
    ],
    contact: 'Start a conversation',
    contactHint: contactEmail,
    planKicker: 'A clearer future for research',
    planTitle: 'From lens to trusted standard.',
    planLead:
      'We ship in horizons — harden the core, prove it with institutions, then bind trust to hardware and interoperability.',
    plans: [
      [
        'NOW',
        'Prototype Validation',
        'Harden detached-manifest attestation, forensics accuracy, and offline verify.',
        'SHA-256 · ECDSA P-256 · block fingerprints',
        'Desktop verifier · eyepiece prototype · continuity maps',
      ],
      [
        'NEXT',
        'Institutional Pilots',
        'Test SITAS with laboratories and academic journals under real ALCOA+ workflows.',
        'Lab policy · publisher review hooks',
        'Pilot kits · training · integrity reports',
      ],
      [
        'FUTURE',
        'Integrity Network',
        'Hardware-bound signing and an interoperable provenance standard across vendors.',
        'Secure element · PKCS#11 · open manifest schema',
        'Cross-lab verify · OEM integrations',
      ],
    ],
    companyKicker: 'Our company',
    companyLine: 'Scientific integrity, built with technology.',
    companyLead: 'We build trust for the evidence that moves science forward.',
    companyBody:
      'From acquisition to publication, Verisci protects biomedical image provenance with capture-time attestation and detached cryptographic proof — originals remain bit-for-bit intact.',
    aboutKicker: 'Driven by belief. United by purpose.',
    aboutTitle: 'Images that carry their own proof.',
    aboutBody:
      'Verisci builds SITAS where biomedical imaging meets cryptographic provenance — a product company, not a slide deck.',
    aboutTeamTitle: 'The team',
    aboutTeamBody:
      'Engineers, imaging scientists, and integrity advocates. We ship hardware-aware software, speak ALCOA+ fluently, and treat every pixel as potential evidence.',
    aboutFocus: [
      ['Imaging', 'Microscope workflows, eyepiece optics, capture context'],
      ['Cryptography', 'SHA-256, ECDSA P-256, RFC 3161 TSA, key custody'],
      ['Integrity', 'ALCOA+, publisher review, tamper localization'],
    ],
    promise: 'Our promise',
    promiseBody:
      'We never rewrite your science to prove it. Proof lives beside the file — detached, auditable, offline-ready.',
    footer: 'Proof Behind Every Pixel.',
    scroll: 'Scroll to explore',
    principles: ['Integrity', 'Precision', 'Transparency'],
    footerTag: 'Integrity / Precision / Transparency',
    copyright: '© 2026 Verisci. All rights reserved.',
    ctaPrimary: 'Talk to us',
    ctaTalk: 'Talk to us',
    ctaPilot: 'Request a pilot',
    ctaDownload: 'Download overview',
    ctaSeeProduct: 'See Product',
    ctaSeeVerify: 'See Verify',
    ctaSeeDev: 'Development Plan',
    ctaSeePartner: 'Partnership',
    ctaSeeIntroduce: 'Explore SITAS Overview',
    navTry: 'Try SITAS',
    navOverview: 'SITAS Overview',
    navBasic: 'SITAS BASIC',
    navPro: 'SITAS PRO',
    descProduct: 'What makes SITAS different',
    navHighlights: 'Key Highlights',
    teamKicker: 'Team',
    teamTitle: 'The people behind SITAS.',
    teamLead: 'Imaging, cryptography and integrity — one small team.',
    descCases: 'Tamper localization examples',
    ctaVerifyImage: 'Verify an image',
    ctaLearnBasic: 'Learn about BASIC',
    ctaLearnPro: 'Learn about PRO',
    ctaLearnApp: 'Explore Companion',
    ctaDownloadMac: 'Download for Mac',
    ctaDownloadWin: 'Download for Windows',
    moduleBasic: {
      kicker: '01 / Hardware',
      title: 'SITAS BASIC',
      body: 'Entry encrypted eyepiece path. Capture-time detached manifest — SHA-256 integrity, ECDSA P-256 signature — without rewriting a single scientific pixel.',
      meta: 'Eyepiece path · Detached manifest · Offline-ready verify',
      visual: 'VISUAL / SITAS BASIC',
    },
    modulePro: {
      kicker: '02 / Hardware+',
      title: 'SITAS PRO',
      body: 'Higher-tier capture path for demanding labs. Same cryptographic model, richer capture context, and a clear path to hardware-bound keys.',
      meta: 'Extended context · TSA-ready · Secure-element roadmap',
      visual: 'VISUAL / SITAS PRO',
    },
    moduleApp: {
      title: 'Companion App',
      body: 'Desktop attestation and offline verification. Load image + .sitas manifest, recompute hash, inspect signatures and block fingerprints, export an audit trail.',
      meta: 'Attest · Verify · Continuity map · Certificate export',
    },
    verifyKicker: 'Attestation check',
    verifyTitle: 'Image verification.',
    verifyLead:
      'Upload a research image and, if you have one, its detached SITAS manifest. We hash the file in your browser and compare it to the sidecar — a preview of offline verify.',
    verifyImageTitle: 'Image',
    verifyImageHint: 'Original capture file. We never upload it; hashing stays on this device.',
    verifyImageDrop: 'Drop image or browse',
    verifyImageSub: 'PNG · JPEG · TIFF · WebP',
    verifyManifestTitle: 'Manifest (optional)',
    verifyManifestHint: 'Detached sidecar (.json / .sitas). Without it we can only report “not SITAS-attested.”',
    verifyManifestDrop: 'Drop manifest or browse',
    verifyManifestSub: '.json · .sitas',
    verifyClear: 'Clear',
    verifyRun: 'Verify image',
    verifyRunning: 'Hashing…',
    verifyNeedImage: 'Add an image to begin.',
    verifyStatusAttested: 'Attested · hash match',
    verifyStatusNotAttested: 'Not SITAS-attested',
    verifyStatusMismatch: 'Manifest present · hash mismatch',
    verifyStatusDemo: 'Preview / demo verification',
    verifyMsgAttested:
      'Content hash matches the detached manifest. Signer and time fields are shown when present. Full ECDSA / TSA validation belongs in the Companion App — this page is an honest browser preview.',
    verifyMsgNotAttested:
      'No usable SITAS manifest was provided, or it could not be parsed. That does not mean the image is forged — only that this browser session cannot attest it. Capture-time attestation starts with SITAS hardware.',
    verifyMsgMismatch:
      'A manifest was found, but its content hash does not match this file. The image may have been edited after attestation, or the wrong sidecar was paired.',
    verifyHashLabel: 'Image SHA-256',
    verifyManifestHashLabel: 'Manifest content hash',
    verifySignerLabel: 'Signer',
    verifyTimeLabel: 'Time',
    verifyAlgoLabel: 'Algorithm',
    verifyFileLabel: 'File',
    verifyDownloadCert: 'Download certificate',
    verifyDemoNote:
      'Browser preview: SHA-256 via Web Crypto. ECDSA P-256 and RFC 3161 checks are summarized from the manifest when present — cryptographic signature verify runs in the Companion App.',
    verifyCtaLearn: 'Learn about SITAS',
    verifyCertTitle: 'SITAS verification certificate',
    verifyCertFooter: 'Generated client-side by sitas.tech · Preview verification · © Verisci',
    verifyCardImage: '01 / Image',
    verifyCardManifest: '02 / Manifest · optional',
    verifyExplainer:
      'The manifest is the detached, signed evidence written at capture. Without it we can compute the image fingerprint, but cannot confirm SITAS attestation.',
    verifyTrySample: 'Try a sample',
    verifyLoadingSample: 'Loading sample…',
    verifyStatusTampered: 'Tampered · hash mismatch',
    verifyMsgTampered:
      'The manifest’s content hash does not match this file. The image was changed after attestation — or the wrong manifest was paired.',
    verifyDownloadPdf: 'Download certificate (PDF)',
    verifyGeneratingPdf: 'Generating PDF…',
    verifyDimensionsLabel: 'Dimensions',
    verifyManifestIdLabel: 'Manifest ID',
    verifyMatchLabel: 'Manifest hash match',
    verifyMatchYes: 'Match',
    verifyMatchNo: 'No match',
    verifyReplace: 'Replace',
    verifyResultTitle: 'Verification result',
    verifyNoManifestNote: 'File fingerprint only. Usable verification evidence is required for a comparison.',
    verifyStatusUnreadable: 'Unreadable · lossy or undecodable',
    verifyMsgUnreadable:
      'This file is lossy (e.g. JPEG) or could not be decoded in the browser, so an embedded mark cannot survive or be read. Provide the lossless original, or the original plus its detached manifest.',
    verifyMsgLsbAttested:
      'A validly signed SITAS embedded mark was found, and the image content matches the hash recorded in it at capture.',
    verifyMsgLsbTampered:
      'A SITAS embedded mark was found, but the image content no longer matches it. The highlighted blocks differ from the attested state.',
    verifyMethodLabel: 'Method',
    verifyMethodLsb: 'Embedded LSB mark · spec preview v0',
    verifyMethodManifest: 'Detached manifest · SHA-256',
    verifyMethodNone: 'No SITAS mark found · no manifest',
    verifySigLabel: 'Mark signature',
    verifySigValid: 'Valid · ECDSA P-256 (key self-asserted, not checked against a registry)',
    verifySigInvalid: 'Invalid signature',
    verifyBadBlocksLabel: 'Changed blocks',
    verifyTamperMapLabel: 'Tamper map · 32×32 px blocks',
    verifyLsbPreview:
      'Spec preview v0 — embedded marks are not yet written by the SITAS App, which uses detached manifests and never modifies the original.',
    verifySampleLsb: 'Marked sample',
    verifySampleTampered: 'Tampered sample',
    verifySampleManifest: 'Manifest sample',
    verifyDownloadReport: 'Download verification report (PDF)',
    verifyNoMark: 'No SITAS mark found',
    detailBasic: {
      kicker: 'Entry hardware',
      title: 'SITAS BASIC',
      lead:
        'The entry encrypted eyepiece path. Capture-time detached attestation — SHA-256 integrity and ECDSA P-256 signatures — without rewriting a single scientific pixel.',
      heroAlt: 'White SITAS Basic resting beside a microscope on a lab bench',
      specsTitle: 'Key specs',
      specs: [
        ['Integrity', 'SHA-256 content digest at capture'],
        ['Authenticity', 'ECDSA P-256 detached signature'],
        ['Manifest', 'Sidecar beside the original file'],
        ['Verify', 'Offline-ready with Companion App'],
        ['ALCOA+', 'Supports Original without mutating pixels'],
        ['Form factor', 'Eyepiece-class capture path'],
      ],
      howTitle: 'How it works',
      howSteps: [
        [
          'Capture',
          'Optical acquisition through the SITAS BASIC path. Pixels remain the scientific record.',
        ],
        [
          'Attest',
          'A detached manifest binds SHA-256 and signer identity at the moment of capture.',
        ],
        [
          'Verify',
          'Later, recompute the hash and check the signature offline — image + manifest is enough.',
        ],
      ],
      forTitle: 'Who it is for',
      forItems: [
        ['Research labs', 'Establish capture-time provenance without rewriting acquisition stacks.'],
        ['Teaching & core facilities', 'A clear entry point into attested imaging workflows.'],
        ['Microscope partners', 'Eyepiece integration path for OEM pilots and evaluations.'],
      ],
      ctaLead: 'Start with BASIC. Prove integrity at the lens — then grow into PRO when you need more.',
    },
    detailPro: {
      kicker: 'Higher-tier hardware',
      title: 'SITAS PRO',
      lead:
        'The higher-tier capture path for demanding labs. Same cryptographic model as BASIC, richer capture context, optional RFC 3161 trusted time, and a clear path to hardware-bound keys.',
      heroAlt: 'White SITAS Pro beside a microscope, with a gloved hand holding the mounting ring',
      specsTitle: 'Key specs',
      specs: [
        ['Integrity', 'SHA-256 content digest at capture'],
        ['Authenticity', 'ECDSA P-256 · secure-element roadmap'],
        ['Trusted time', 'Optional RFC 3161 TSA'],
        ['Context', 'Richer capture metadata in the manifest'],
        ['Localization', '32×32 block fingerprints when hashes fail'],
        ['ALCOA+', 'Policy-ready Original for regulated workflows'],
      ],
      howTitle: 'How it works',
      howSteps: [
        [
          'Capture',
          'Acquisition with extended context written beside — not into — the image.',
        ],
        [
          'Attest',
          'Detached manifest with SHA-256, ECDSA P-256, optional TSA, and block fingerprints.',
        ],
        [
          'Verify & localize',
          'Offline verify; when the global hash fails, fingerprints help localize suspect regions.',
        ],
      ],
      forTitle: 'Who it is for',
      forItems: [
        ['Regulated & publication labs', 'ALCOA+ Original with audit-friendly capture-time proof.'],
        ['Publishers & review desks', 'Machine-checkable manifests alongside image submissions.'],
        ['Instrument OEMs', 'Path to hardware-bound signing (PKCS#11 / secure element).'],
      ],
      ctaLead: 'Choose PRO when provenance must travel from eyepiece to peer review with richer proof.',
    },
  },
  zh: {
    nav: ['产品介绍', '核心功能', '合作伙伴', '发展计划', '关于我们'],
    navHome: ['介绍', '产品', '案例', '合作', '发展', '关于'],
    language: '语言',
    mode: '模式',
    light: '白天',
    dark: '夜晚',
    product: '产品',
    cases: '案例研究',
    heroKicker: '科研图像完整性 · 存证始于采集瞬间',
    heroA: '始于镜头。',
    heroB: '证据在帧外成立。',
    discover: '走近 SITAS',
    enter: '进入',
    productKicker: '产品体系',
    productTitle: '可信证据，从仪器端开始。',
    productLead: '仅凭截图或普通元数据，很难判断科研图像是否经历重复使用、拼接或选择性增强。SITAS 将显微镜目镜端硬件与存证软件结合，保留原始图像文件，并让完整性记录从采集延续到学术发表。',
    productFlow: [
      ['采集', '通过显微镜目镜采集图像，在采集时建立记录。'],
      ['存证', '将签名清单作为独立文件，与原始图像一同保存。'],
      ['核验', '将提交的图像与参考记录比对，并标记失配情况以供复核。'],
    ],
    productHwTitle: '硬件路径',
    productHwBody:
      '安装在显微镜目镜端的采集硬件，可融入现有显微成像流程。',
    productSwTitle: '软件路径',
    productSwBody:
      'Companion 将原始图像与 .sitas.json 清单配对。网页工作台在本地比对文件哈希，并读取清单所载的签名和时间字段。',
    productAlcoaTitle: 'ALCOA+ Original',
    productAlcoaBody:
      '保留原始采集文件有助于落实原始性原则。原文件与分离记录可一同留存，供后续复核。',
    productSecureTitle: '安全元件路径',
    productSecureBody:
      '采集软件目前使用软件管理的密钥。硬件绑定密钥及安全元件集成属于后续研发计划。',
    features: [
      [
        '存证',
        '分离清单记录 SHA-256 内容哈希、ECDSA P-256 签名与采集信息。RFC 3161 可信时间戳是可选项。',
      ],
      [
        '定位',
        '具备对应的分块指纹时，可在完整性失配后定位差异区域，辅助后续复核。',
      ],
      [
        '核验',
        '离线重算文件哈希，并与所提供的清单比对。确认签名者需要可信公钥，分离签名和时间戳令牌需另行核验。',
      ],
    ],

    caseKicker: '证据核验',
    caseTitle: '从发现差异到人工复核。',
    caseLead:
      '对比同一演示图像的两个版本，了解分块指纹如何辅助图像完整性复核。',
    original: '参考样本 / 一致',
    altered: '修改样本 / 失配',
    result: '已标出有差异的区域',
    continuity: '演示样本 · 分块比对',
    caseMetricLabel: '指纹分块尺寸',
    caseMetricValue: '32×32 像素',
    caseMapCaption: '此样本的差异分块',
    caseLocalizeTitle: '读懂差异图',
    caseLocalizeBody:
      '具备对应分块指纹时，高亮区域显示图像与参考记录的差异位置。编辑、重新编码或配错参考文件，都可能导致失配。',
    caseVerifyTitle: '复核结果',
    caseVerifySteps: [
      '在试用 SITAS 中载入演示样本并核验。',
      '通过差异图定位复核位置，再检查原始科研记录。',
      '一致表示文件与所提供的参考记录匹配。科研结论与科研诚信问题须另行审查。',
    ],
    caseStudiesLabel: '案例研究',

    partnerKicker: '携手守护科研可信',
    partnerTitle: '连接完整科研生态。',
    partnerLead:
      '当实验室、出版方与仪器厂商共享同一套溯源语言，SITAS 的价值从目镜延伸到同行评议。',
    partners: [
      [
        '科研机构',
        '从实验室采集源头建立可信的图像档案。',
        '面向政策的审计轨迹、ALCOA+ Original 支持，以及监管与学术场景的离线核验。',
      ],
      [
        '学术出版机构',
        '为图像审查增加可验证的完整性层。',
        '投稿附带可机检清单——比纯目视审查更少误报。',
      ],
      [
        '成像设备伙伴',
        '将存证能力融入现有显微成像系统。',
        '目镜与 OEM 路径：在不重写采集软件栈的前提下加入采集时签名。',
      ],
    ],
    contact: '洽谈合作',
    contactHint: contactEmail,

    planKicker: '更清晰可信的科研未来',
    planTitle: '从目镜到可信标准。',
    planLead: '分阶段推进——夯实核心、与机构验证，再将信任绑定到硬件与互操作标准。',
    plans: [
      [
        '现在',
        '原型验证',
        '强化分离清单存证、取证精度与离线核验。',
        'SHA-256 · ECDSA P-256 · 分块指纹',
        '桌面核验器 · 目镜原型 · 连续性图',
      ],
      [
        '下一步',
        '机构试点',
        '与实验室及学术期刊在真实 ALCOA+ 流程中试点。',
        '实验室策略 · 出版审查接口',
        '试点套件 · 培训 · 完整性报告',
      ],
      [
        '未来',
        '完整性网络',
        '硬件绑定签名与跨厂商可互操作的溯源标准。',
        '安全元件 · PKCS#11 · 开放清单模式',
        '跨实验室核验 · OEM 集成',
      ],
    ],

    companyKicker: '关于 Verisci',
    companyLine: '以技术守护科研诚信。',
    companyLead: '让推动科学向前的每一份图像证据，都值得信赖。',
    companyBody:
      '从采集到发表，Verisci 以采集时存证与分离式密码学证明，守护生物医学图像来源——原始文件始终保持逐字节完整。',
    aboutKicker: '因信念而行动，因使命而同行',
    aboutTitle: '科研图像应自带证明。',
    aboutBody:
      'Verisci 在生物医学成像、密码学溯源与科研诚信的交汇处打造 SITAS——是产品公司，不是演示文稿。',
    aboutTeamTitle: '团队',
    aboutTeamBody:
      '工程师、成像科学家与诚信倡导者。我们交付感知硬件的软件，熟悉 ALCOA+，并把每个像素当作潜在证据。',
    aboutFocus: [
      ['成像', '显微镜流程、目镜光学、采集上下文'],
      ['密码学', 'SHA-256、ECDSA P-256、RFC 3161 TSA、密钥托管'],
      ['诚信', 'ALCOA+、出版审查、篡改定位'],
    ],
    promise: '我们的承诺',
    promiseBody:
      '我们不会为了“证明”而改写你的科学。证明与文件并列——分离、可审计，并可离线核验。',
    footer: '每一个像素，皆有证据。',
    scroll: '滑动探索',
    principles: ['诚信', '精准', '透明'],
    footerTag: '诚信 / 精准 / 透明',
    copyright: '© 2026 Verisci. 保留所有权利。',
    ctaPrimary: '联系我们',
    ctaTalk: '联系我们',
    ctaPilot: '申请试点',
    ctaDownload: '下载概览',
    ctaSeeProduct: '查看产品',
    ctaSeeVerify: '查看核验',
    ctaSeeDev: '发展计划',
    ctaSeePartner: '合作伙伴',
    ctaSeeIntroduce: '查看 SITAS 概览',
    navTry: '试用 SITAS',
    navOverview: 'SITAS 概览',
    navBasic: 'SITAS BASIC',
    navPro: 'SITAS PRO',
    descProduct: 'SITAS 的核心优势',
    navHighlights: '核心亮点',
    teamKicker: '团队',
    teamTitle: 'SITAS 背后的人。',
    teamLead: '成像、密码学与科研诚信——一支精干的团队。',
    descCases: '篡改定位案例',
    ctaVerifyImage: '查验图片',
    ctaLearnBasic: '了解 BASIC',
    ctaLearnPro: '了解 PRO',
    ctaLearnApp: '了解 Companion',
    ctaDownloadMac: '下载 Mac 版本',
    ctaDownloadWin: '下载 Windows 版本',
    moduleBasic: {
      kicker: '01 / 硬件',
      title: 'SITAS BASIC',
      body: '入门级加密目镜路径。采集瞬间生成分离存证清单——SHA-256 完整性、ECDSA P-256 签名——不改动任何一个科学像素。',
      meta: '目镜路径 · 分离清单 · 可离线核验',
      visual: 'VISUAL / SITAS BASIC',
    },
    modulePro: {
      kicker: '02 / 硬件+',
      title: 'SITAS PRO',
      body: '面向高要求实验室的进阶采集路径。同一套密码学模型，更丰富的采集上下文，并通向硬件绑定密钥。',
      meta: '扩展上下文 · TSA 就绪 · 安全元件路线图',
      visual: 'VISUAL / SITAS PRO',
    },
    moduleApp: {
      title: 'Companion App',
      body: '桌面端存证与离线核验。加载图像与 .sitas 清单，重算哈希、检查签名与分块指纹，并导出审计轨迹。',
      meta: '存证 · 核验 · 连续性图 · 证书导出',
    },
    verifyKicker: '存证查验',
    verifyTitle: '图片查验。',
    verifyLead:
      '上传科研图像，以及（如有）分离的 SITAS 存证清单。我们在浏览器内计算哈希并与侧车比对——这是离线核验的预览体验。',
    verifyImageTitle: '图像',
    verifyImageHint: '采集原文件。不会上传；哈希仅在本机完成。',
    verifyImageDrop: '拖放图像或选择文件',
    verifyImageSub: 'PNG · JPEG · TIFF · WebP',
    verifyManifestTitle: '存证清单（可选）',
    verifyManifestHint: '分离侧车（.json / .sitas）。若无清单，我们只能报告“未经 SITAS 存证”。',
    verifyManifestDrop: '拖放清单或选择文件',
    verifyManifestSub: '.json · .sitas',
    verifyClear: '清除',
    verifyRun: '开始核验',
    verifyRunning: '计算哈希…',
    verifyNeedImage: '请先添加图像。',
    verifyStatusAttested: '已存证 · 哈希一致',
    verifyStatusNotAttested: '未经 SITAS 存证',
    verifyStatusMismatch: '有清单 · 哈希不一致',
    verifyStatusDemo: '预览 / 演示核验',
    verifyMsgAttested:
      '内容哈希与分离清单一致。如有签发者与时间字段将一并展示。完整 ECDSA / TSA 校验属于 Companion App——本页为诚实的浏览器预览。',
    verifyMsgNotAttested:
      '未提供可用的 SITAS 清单，或无法解析。这并不表示图像被伪造——只是本次浏览器会话无法为其背书。采集时存证从 SITAS 硬件开始。',
    verifyMsgMismatch:
      '找到了清单，但其内容哈希与此文件不一致。图像可能在存证后被编辑，或配对了错误的侧车。',
    verifyHashLabel: '图像 SHA-256',
    verifyManifestHashLabel: '清单内容哈希',
    verifySignerLabel: '签发者',
    verifyTimeLabel: '时间',
    verifyAlgoLabel: '算法',
    verifyFileLabel: '文件',
    verifyDownloadCert: '下载证书',
    verifyDemoNote:
      '浏览器预览：经 Web Crypto 计算 SHA-256。ECDSA P-256 与 RFC 3161 字段在清单存在时摘要展示——密码学签名核验请使用 Companion App。',
    verifyCtaLearn: '了解 SITAS',
    verifyCertTitle: 'SITAS 核验证书',
    verifyCertFooter: '由 sitas.tech 客户端生成 · 预览核验 · © Verisci',
    verifyCardImage: '01 / 图像',
    verifyCardManifest: '02 / 存证清单 · 可选',
    verifyExplainer: '存证清单是采集时生成的分离式签名证据。没有清单时，我们能计算图像指纹，但无法确认 SITAS 存证。',
    verifyTrySample: '试用示例',
    verifyLoadingSample: '正在加载示例…',
    verifyStatusTampered: '疑似篡改 · 哈希不一致',
    verifyMsgTampered: '清单中的内容哈希与此文件不一致。图像可能在存证后被修改，或配对了错误的清单。',
    verifyDownloadPdf: '下载认证证书 (PDF)',
    verifyGeneratingPdf: '正在生成 PDF…',
    verifyDimensionsLabel: '尺寸',
    verifyManifestIdLabel: '清单 ID',
    verifyMatchLabel: '清单哈希比对',
    verifyMatchYes: '一致',
    verifyMatchNo: '不一致',
    verifyReplace: '更换',
    verifyResultTitle: '核验结果',
    verifyNoManifestNote: '仅计算文件指纹。需要可用的验证凭证才能进行对照。',
    verifyStatusUnreadable: '无法读取 · 有损或无法解码',
    verifyMsgUnreadable: '该文件为有损格式（如 JPEG）或浏览器无法解码，嵌入标记无法保留或读取。请提供无损原图，或原图加分离式清单。',
    verifyMsgLsbAttested: '检测到签名有效的 SITAS 嵌入标记，且图像内容与其中记录的采集时哈希一致。',
    verifyMsgLsbTampered: '检测到 SITAS 嵌入标记，但图像内容已与其不符。高亮区块与存证状态不一致。',
    verifyMethodLabel: '方法',
    verifyMethodLsb: '嵌入式 LSB 标记 · 规范预览 v0',
    verifyMethodManifest: '分离式清单 · SHA-256',
    verifyMethodNone: '未发现 SITAS 标记 · 无清单',
    verifySigLabel: '标记签名',
    verifySigValid: '有效 · ECDSA P-256（公钥为自声明，未与设备注册表核对）',
    verifySigInvalid: '签名无效',
    verifyBadBlocksLabel: '改动区块',
    verifyTamperMapLabel: '篡改分布 · 32×32 像素区块',
    verifyLsbPreview: '规范预览 v0 —— SITAS App 目前不写入嵌入标记；App 使用分离式清单，原图永不修改。',
    verifySampleLsb: '嵌入标记样例',
    verifySampleTampered: '篡改样例',
    verifySampleManifest: '清单样例',
    verifyDownloadReport: '下载查验报告（PDF）',
    verifyNoMark: '未发现 SITAS 标记',
    detailBasic: {
      kicker: '入门硬件',
      title: 'SITAS BASIC',
      lead:
        '入门级加密目镜路径。采集瞬间完成分离式存证——SHA-256 完整性与 ECDSA P-256 签名——不改动任何一个科学像素。',
      heroAlt: '白色 SITAS Basic 放在显微镜旁的实验台上',
      specsTitle: '关键规格',
      specs: [
        ['完整性', '采集时 SHA-256 内容摘要'],
        ['真实性', 'ECDSA P-256 分离签名'],
        ['清单', '与原文件并列的侧车存证'],
        ['核验', 'Companion App 可离线核验'],
        ['ALCOA+', '支持 Original，且不改动像素'],
        ['形态', '目镜级采集路径'],
      ],
      howTitle: '工作方式',
      howSteps: [
        ['采集', '经 SITAS BASIC 光路采集。像素仍是科学记录。'],
        ['存证', '采集瞬间生成分离清单，绑定 SHA-256 与签发者。'],
        ['核验', '之后重算哈希并检查签名——图像 + 清单即可离线完成。'],
      ],
      forTitle: '适用对象',
      forItems: [
        ['科研实验室', '在不重写采集软件栈的前提下建立采集时溯源。'],
        ['教学与公共平台', '进入存证成像流程的清晰入门路径。'],
        ['显微镜伙伴', '面向 OEM 试点与评估的目镜集成路径。'],
      ],
      ctaLead: '从 BASIC 开始，在镜头端证明完整性——需要更强能力时再升级到 PRO。',
    },
    detailPro: {
      kicker: '进阶硬件',
      title: 'SITAS PRO',
      lead:
        '面向高要求实验室的进阶采集路径。与 BASIC 同一套密码学模型，更丰富的采集上下文，可选 RFC 3161 可信时间，并通向硬件绑定密钥。',
      heroAlt: '白色 SITAS Pro 立在显微镜旁，一只戴手套的手拿着安装环',
      specsTitle: '关键规格',
      specs: [
        ['完整性', '采集时 SHA-256 内容摘要'],
        ['真实性', 'ECDSA P-256 · 安全元件路线图'],
        ['可信时间', '可选 RFC 3161 TSA'],
        ['上下文', '清单中更丰富的采集元数据'],
        ['定位', '哈希失配时 32×32 分块指纹'],
        ['ALCOA+', '面向监管流程的 Original 支持'],
      ],
      howTitle: '工作方式',
      howSteps: [
        ['采集', '采集时写入扩展上下文——写在图像旁，而非图像内。'],
        ['存证', '分离清单含 SHA-256、ECDSA P-256、可选 TSA 与分块指纹。'],
        ['核验与定位', '离线核验；全局哈希失败时，指纹帮助定位嫌疑区域。'],
      ],
      forTitle: '适用对象',
      forItems: [
        ['监管与发表实验室', '可审计的采集时证明，对齐 ALCOA+ Original。'],
        ['出版与审稿方', '投稿图像附带可机检清单。'],
        ['仪器 OEM', '通向硬件绑定签名（PKCS#11 / 安全元件）。'],
      ],
      ctaLead: '当溯源需要从目镜走到同行评议，并携带更完整证明时，选择 PRO。',
    },
  },
}
