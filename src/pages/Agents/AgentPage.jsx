/*
Copyright (C) 2026 Freetoken
*/
import React, { lazy, Suspense } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Image, Video, PenTool, Bot, BookOpen } from 'lucide-react';
import { Button, Spin } from '@douyinfe/semi-ui';

const TextToImagePanel = lazy(() => import('./TextToImagePanel'));
const TextToVideoPanel = lazy(() => import('./TextToVideoPanel'));
const ImageEditPanel = lazy(() => import('./ImageEditPanel'));
const AssistantPanel = lazy(() => import('./AssistantPanel'));
const OpenMontagePanel = lazy(() => import('./OpenMontagePanel'));

const agentConfig = {
  'text-to-image': {
    title: '文生图',
    icon: <Image size={24} />,
    color: '#0ea5e9',
    panel: 'text-to-image',
  },
  'text-to-video': {
    title: '文生视频',
    icon: <Video size={24} />,
    color: '#8b5cf6',
    panel: 'text-to-video',
  },
  'image-edit': {
    title: 'P图 / 修改',
    icon: <PenTool size={24} />,
    color: '#f97316',
    panel: 'image-edit',
  },
  'assistant': {
    title: 'AI 助手',
    icon: <Bot size={24} />,
    color: '#10b981',
    panel: 'assistant',
  },
  'knowledge': {
    title: '知识库问答',
    icon: <BookOpen size={24} />,
    color: '#06b6d4',
    panel: 'assistant',
  },
  'openmontage': {
    title: 'OpenMontage',
    icon: <Video size={24} />,
    color: '#ec4899',
    panel: 'openmontage',
  },
};

const PanelLoader = ({ children }) => (
  <Suspense fallback={
    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 400 }}>
      <Spin size='large' />
    </div>
  }>
    {children}
  </Suspense>
);

const AgentPage = () => {
  const { category } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const config = agentConfig[category] || agentConfig['text-to-image'];

  const renderPanel = () => {
    switch (config.panel) {
      case 'text-to-image':
        return <PanelLoader><TextToImagePanel category={category} /></PanelLoader>;
      case 'text-to-video':
        return <PanelLoader><TextToVideoPanel category={category} /></PanelLoader>;
      case 'image-edit':
        return <PanelLoader><ImageEditPanel category={category} /></PanelLoader>;
      case 'assistant':
        return <PanelLoader><AssistantPanel category={category} /></PanelLoader>;
      case 'openmontage':
        return <PanelLoader><OpenMontagePanel category={category} /></PanelLoader>;
      default:
        return <PanelLoader><TextToImagePanel category={category} /></PanelLoader>;
    }
  };

  return (
    <div style={{ padding: '16px 24px', maxWidth: 1400, margin: '76px auto 0' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <Button icon={<ArrowLeft size={18} />} theme='borderless' onClick={() => navigate('/console/agents')} />
        <div style={{ color: config.color }}>{config.icon}</div>
        <h2 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#0f172a' }}>{config.title}</h2>
      </div>
      {renderPanel()}
    </div>
  );
};

export default AgentPage;
