const { toEmotionalStability } = require('./contentLibrary');
/**
 * AI时代能力画像 — 三力模块
 * 
 * 字段名适配说明（现有系统 → 本模块内部）：
 *   neuroticism       → 反向后作为 emotionalStability（120 - neuroticism）
 *   ai_adaptability   → aiAdaptability
 *   human_value       → humanValue
 *   life_integration  → lifeIntegration
 *   entrepreneurship  → entrepreneurship（同名，无需转换）
 */

// ============================================================
// 第一步：字段名标准化（适配现有 scores 对象）
// ============================================================

function normalizeScores(scores) {
  return {
    openness:              scores.openness              || 50,
    conscientiousness:     scores.conscientiousness     || 50,
    extraversion:          scores.extraversion          || 50,
    agreeableness:         scores.agreeableness         || 50,
    // ⚠️ 关键：现有系统存的是 neuroticism（高=不稳定），这里反向转换
    emotionalStability:    toEmotionalStability(scores.neuroticism ?? 60),
    aiAdaptability:        scores.ai_adaptability       || 50,
    humanValue:            scores.human_value           || 50,
    lifeIntegration:       scores.life_integration      || 50,
    entrepreneurship:      scores.entrepreneurship      || 50,
  };
}

// ============================================================
// 第二步：计算三力分数
// ============================================================

function calculateThreeForces(rawScores) {
  const s = normalizeScores(rawScores);

  const visionForce = Math.round(
    s.openness * 0.6 + s.aiAdaptability * 0.4
  );

  const judgmentForce = Math.round(
    s.emotionalStability * 0.5 + s.conscientiousness * 0.5
  );

  const creativityForce = Math.round(
    s.openness * 0.5 + s.entrepreneurship * 0.5
  );

  // 思维主导类型
  const typeScores = {
    executorType:  s.conscientiousness,
    creatorType:   s.openness,
    judgeType:     s.emotionalStability,
  };

  const maxScore = Math.max(...Object.values(typeScores));
  const dominantEntries = Object.entries(typeScores)
    .filter(([, v]) => v >= maxScore - 10);

  const thinkingType = dominantEntries.length >= 2
    ? 'composite'
    : dominantEntries[0][0];

  return { visionForce, judgmentForce, creativityForce, thinkingType };
}

// ============================================================
// 第三步：分数段标签
// ============================================================

function getForceLevel(score) {
  if (score >= 75) return 'strong';
  if (score >= 55) return 'moderate';
  if (score >= 35) return 'developing';
  return 'priority';
}

function getRankedForces(visionForce, judgmentForce, creativityForce) {
  const forces = { vision: visionForce, judgment: judgmentForce, creativity: creativityForce };
  const sorted = Object.entries(forces).sort((a, b) => b[1] - a[1]);
  return { strongest: sorted[0][0], weakest: sorted[sorted.length - 1][0] };
}

// ============================================================
// 第四步：基于现有三力得分生成规则式解释（无外部API费用）
// ============================================================

function generateThreeForcesContent(userData, threeForces) {
  const items = [
    { name:'愿景力', score:threeForces.visionForce, focus:'从真实需求出发，比较不同的目标和未来可能性', task:'选择一个学习或生活问题，请AI提出三种可能方向，记录你自己的目标、选择依据和下一步。' },
    { name:'判断力', score:threeForces.judgmentForce, focus:'区分事实、假设与价值判断，核查AI输出并承担最终决策', task:'针对一项AI建议，列出证据、未知因素和风险，核对两个独立来源后写下自己的决定。' },
    { name:'创造力', score:threeForces.creativityForce, focus:'提出多种可能方案，通过小规模行动、反馈和迭代创造价值', task:'从自己的兴趣选择一个小问题，与AI提出三种方案，制作一个最小原型并请真实使用者反馈。' }
  ];
  const typeMap = {
    executorType:['执行型','现有自评指标中，尽责性相对突出。可以借助任务拆解、过程记录和持续行动推动项目落地；同时留出探索与重新定义目标的空间。'],
    creatorType:['创造型','现有自评指标中，开放性相对突出。可以借助AI探索新视角、生成多种方案；同时通过证据核查、选择标准和持续行动筛选想法。'],
    judgeType:['判断型','现有自评指标中，情绪稳定性相对突出。可以在比较选择、识别风险及面对不确定性时发挥这一倾向；同时主动探索不同方向并用小项目验证判断。'],
    composite:['复合型','现有自评指标中，多个思维倾向的得分接近。可以在探索、判断和执行之间灵活切换，并依据任务需求有意识地选择不同方法。']
  };
  if(items.some(x=>!Number.isFinite(x.score)||x.score<0||x.score>100)||!typeMap[threeForces.thinkingType]) throw Error('invalid three forces result');
  const hi=Math.max(...items.map(x=>x.score)),lo=Math.min(...items.map(x=>x.score));
  const top=items.filter(x=>x.score===hi).map(x=>x.name).join('、');
  const low=items.filter(x=>x.score===lo).map(x=>x.name).join('、');
  const relative=hi===lo?'三项得分相同，可结合现实任务选择练习重点。':`${top}是本次相对高分项，${low}是相对低分项；这不代表实际能力已经得到独立验证。`;
  const types=typeMap[threeForces.thinkingType];
  const description=score=>score>=75?'本次自评处于明显优势区，可在更复杂的真实任务中验证并巩固。':score>=55?'本次自评处于可用基础区，可通过稳定的实践流程将现有倾向转化为行动。':score>=35?'本次自评提示发展空间，适合从低风险的小任务开始反复练习。':'本次自评提示优先探索方向，建议先选择一个可完成的小任务，并获得反馈。';
  return [
    '【模块1】核心洞察',
    `本次规则画像为${types[0]}。${relative}以下内容依据自评得分及预设规则生成，仅供自我发展反思，不是心理诊断或能力认证。`,
    '',
    '【模块2】你的思维主导类型',
    types[1],
    '',
    '【模块3】你的三力画像',
    ...items.flatMap(x=>[`**${x.name} ${x.score}分**`,`${description(x.score)}练习重点：${x.focus}。行动建议：${x.task}`,'']),
    '【模块4】你的下一步',
    '选择一项对你当前生活或学习最有意义的小项目，记录自己的判断、行动及反馈；完成后复盘哪些方法可以迁移到新任务。继续完成《AI时代能力重构自测》，看清你当前的真实行动层级。'
  ].join('\n');
}

// ============================================================
// 第六步：将生成内容渲染到 PDF（PDFKit）
// ============================================================

function renderThreeForcesInPDF(doc, colors, threeForces, content) {
  const { visionForce, judgmentForce, creativityForce, thinkingType } = threeForces;

  const typeNameMap = {
    executorType: '执行型', creatorType: '创造型',
    judgeType: '判断型', composite: '复合型',
  };

  // 章节标题
  doc.font('ChineseBold').fontSize(18).fillColor(colors.primary)
    .text('你的AI时代能力画像', { align: 'center' });
  doc.moveDown(0.3);
  doc.font('Chinese').fontSize(11).fillColor(colors.lightText)
    .text('Your AI Era Capability Profile', { align: 'center' });
  doc.moveDown(1.5);

  // 三力分数条
  const barStartX = 60;
  const barWidth = 430;
  const forces = [
    { label: '愿景力  Vision', score: visionForce,    color: colors.secondary },
    { label: '判断力  Judgment', score: judgmentForce, color: colors.green },
    { label: '创造力  Creativity', score: creativityForce, color: colors.orange },
  ];

  forces.forEach(({ label, score, color }) => {
    doc.font('ChineseBold').fontSize(10).fillColor(colors.text)
      .text(`${label}`, barStartX, doc.y, { continued: true })
      .font('Chinese').fillColor(color)
      .text(`  ${score}分`, { align: 'right' });

    const barY = doc.y + 2;
    // 背景条
    doc.rect(barStartX, barY, barWidth, 10)
      .fill('#E5E7EB');
    // 分数条
    doc.rect(barStartX, barY, Math.round(barWidth * score / 100), 10)
      .fill(color);
    doc.moveDown(1.5);
  });

  // 思维类型标签
  doc.moveDown(0.5);
  const typeLabel = `思维主导类型：${typeNameMap[thinkingType] || thinkingType}`;
  const typeLabelWidth = 180;
  const typeLabelX = (doc.page.width - typeLabelWidth) / 2;
  doc.rect(typeLabelX, doc.y, typeLabelWidth, 22).fill(colors.secondary);
  doc.font('ChineseBold').fontSize(11).fillColor('white')
    .text(typeLabel, typeLabelX, doc.y - 18, { width: typeLabelWidth, align: 'center' });
  doc.moveDown(2.5);

  // 分割线
  doc.moveTo(50, doc.y).lineTo(545, doc.y).stroke(colors.border);
  doc.moveDown(1);

  // Claude 生成的正文内容
  const lines = content.split('\n');
  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) {
      doc.moveDown(0.6);
      return;
    }

    // 模块标题行：【模块N】
    if (trimmed.startsWith('###') || trimmed.startsWith('【模块')) {
      const cleanTitle = trimmed.replace(/^###\s*/, '').replace(/^\*\*/, '').replace(/\*\*$/, '');
      doc.moveDown(0.4);
      doc.font('ChineseBold').fontSize(12).fillColor(colors.primary)
        .text(cleanTitle, 50, doc.y, { width: 495 });
      doc.moveDown(0.5);
      return;
    }

    // 三力子标题行：**愿景力 XX分**
    if (trimmed.startsWith('**') && trimmed.endsWith('**')) {
      const cleanTitle = trimmed.replace(/\*\*/g, '');
      doc.font('ChineseBold').fontSize(11).fillColor(colors.orange)
        .text(cleanTitle, 50, doc.y, { width: 495 });
      doc.moveDown(0.3);
      return;
    }

    // 正文
    doc.font('Chinese').fontSize(10).fillColor(colors.text)
      .text(trimmed, 50, doc.y, { width: 495, lineGap: 3 });
    doc.moveDown(0.3);
  });

  doc.moveDown(1);
}

// ============================================================
// 导出
// ============================================================

module.exports = {
  calculateThreeForces,
  generateThreeForcesContent,
  renderThreeForcesInPDF,
};
