/*
Copyright (C) 2026 Freetoken
*/

import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Image, Video, PenTool, Bot, BookOpen } from 'lucide-react';
import { Card, Button, Tag } from '@douyinfe/semi-ui';

const agentCategories = [
  {
    key: 'text-to-image',
    title: '文生图',
    description: '输入文字描述，AI 自动生成高质量图片。支持 Midjourney、Stable Diffusion、阿里万相等多种模型。',
    icon: <Image size={32} />,
    color: '#0ea5e9',
    tags: ['多模型', '高分辨率'],
  },
  {
    key: 'text-to-video',
    title: '文生视频',
    description: '输入文字描述或参考图片，AI 生成短视频内容。适用于营销、演示、创意等场景。',
    icon: <Video size={32} />,
    color: '#8b5cf6',
    tags: ['视频生成', '可参考图'],
  },
  {
    key: 'image-edit',
    title: 'P图 / 修改',
    description: '上传原始图片，输入修改指令，AI 自动完成图片编辑。支持局部修改、风格转换、背景替换等。',
    icon: <PenTool size={32} />,
    color: '#f97316',
    tags: ['智能编辑', '局部修改'],
  },
  {
    key: 'assistant',
    title: 'AI 助手',
    description: '基于大语言模型的智能对话助手，支持代码编写、文案撰写、翻译、问答等多种任务。',
    icon: <Bot size={32} />,
    color: '#10b981',
    tags: ['对话式', '多场景'],
  },
  {
    key: 'knowledge',
    title: '知识库问答',
    description: '基于 RAG 技术的知识库智能问答，上传文档即可构建专属知识库，精准回答专业问题。',
    icon: <BookOpen size={32} />,
    color: '#06b6d4',
    tags: ['RAG', '文档问答'],
  },
  {
    key: 'openmontage',
    title: 'OpenMontage',
    description: '开源 AI 视频制作系统，支持文生视频、纪录片剪辑、动画短片等多种制作流水线。12 条流水线，100+ 工具，700+ 技能文件。',
    icon: <Video size={32} />,
    color: '#ec4899',
    tags: ['视频制作', '开源'],
  },
];

const AgentCard = ({ agent }) => {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <Card
      className='tm-glass-card'
      style={{
        borderRadius: '1.25rem',
        border: '1px solid rgba(56, 189, 248, 0.3)',
        background: 'rgba(255, 255, 255, 0.75)',
        backdropFilter: 'blur(12px)',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
      bodyStyle={{ flex: 1, display: 'flex', flexDirection: 'column' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
        <div
          style={{
            width: 56,
            height: 56,
            borderRadius: 16,
            background: `${agent.color}15`,
            border: `1px solid ${agent.color}40`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: agent.color,
            flexShrink: 0,
          }}
        >
          {agent.icon}
        </div>
        <div style={{ flex: 1 }}>
          <h3 style={{ margin: 0, fontSize: 18, fontWeight: 800, color: '#0f172a' }}>
            {t(agent.title)}
          </h3>
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
            {agent.tags.map((tag) => (
              <Tag key={tag} size='small' style={{ background: `${agent.color}10`, color: agent.color, border: `1px solid ${agent.color}30` }}>
                {t(tag)}
              </Tag>
            ))}
          </div>
        </div>
      </div>
      <p style={{ flex: 1, margin: '0 0 16px 0', fontSize: 14, lineHeight: 1.7, color: '#64748b' }}>
        {t(agent.description)}
      </p>
      <Button
        theme='solid'
        style={{
          background: `linear-gradient(135deg, ${agent.color}, ${agent.color}cc)`,
          border: 'none',
          borderRadius: 10,
          fontWeight: 700,
        }}
        block
        onClick={() => navigate(`/console/agents/${agent.key}`)}
      >
        {t('立即使用')}
      </Button>
    </Card>
  );
};

const AgentsCenter = () => {
  const { t } = useTranslation();

  return (
    <div style={{ padding: '24px 32px', maxWidth: 1200, margin: '84px auto 0' }}>
      <div style={{ marginBottom: 32, textAlign: 'center' }}>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.2em', textTransform: 'uppercase', color: '#0ea5e9', marginBottom: 8 }}>
          Agent Center
        </div>
        <h1 style={{ fontSize: 32, fontWeight: 900, color: '#0f172a', margin: '0 0 8px 0' }}>
          {t('智能体中心')}
        </h1>
        <p style={{ fontSize: 16, color: '#64748b', fontWeight: 500 }}>
          {t('选择一个智能体，开始您的 AI 创作之旅')}
        </p>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
          gap: 20,
        }}
      >
        {agentCategories.map((agent) => (
          <AgentCard key={agent.key} agent={agent} />
        ))}
      </div>
    </div>
  );
};

export default AgentsCenter;
