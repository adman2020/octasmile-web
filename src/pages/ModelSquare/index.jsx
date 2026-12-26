import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { Card, Typography, Tag, Input, Button, Modal, Popconfirm, Spin } from '@douyinfe/semi-ui';
import { Search, Sparkles, Code, FileText, Video, Brain, Zap, Plus, Edit, Trash2 } from 'lucide-react';

const { Title, Text } = Typography;

const iconMap = { 
  Brain: React.createElement(Brain, {size:24}), 
  Code: React.createElement(Code, {size:24}), 
  Zap: React.createElement(Zap, {size:24}), 
  Video: React.createElement(Video, {size:24}), 
  Sparkles: React.createElement(Sparkles, {size:24}), 
  FileText: React.createElement(FileText, {size:24}) 
};

const categoryColors = { 
  '推理': '#6366f1', '开发': '#10b981', '通用': '#f59e0b', '视频': '#ec4899', 
  '安全': '#8b5cf6', '全能': '#0ea5e9', '智能体': '#14b8a6' 
};

const ModelSquare = () => {
  const { t } = useTranslation();
  const [models, setModels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [isAdmin, setIsAdmin] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({ name: '', description: '', icon: 'Brain', category: '', tags: '' });

  // 从后端 API 获取模型列表
  useEffect(() => {
    fetchModels();
    
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    setIsAdmin(user.role === 'admin' || user.role === 'root');
  }, []);

  const fetchModels = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/model-square');
      if (response.ok) {
        const data = await response.json();
        setModels(Array.isArray(data.data) ? data.data : []);
      } else {
        console.error('Failed to fetch models:', response.status);
        setModels([]);
      }
    } catch (error) {
      console.error('Error fetching models:', error);
      setModels([]);
    } finally {
      setLoading(false);
    }
  };

  const filtered = models.filter(m => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (m.model_name || m.name || '').toLowerCase().includes(q) || 
           (m.description || '').toLowerCase().includes(q);
  });

  const handleAdd = () => {
    setEditingId(null);
    setFormData({ name: '', description: '', icon: 'Brain', category: '', tags: '' });
    setShowModal(true);
  };

  const handleEdit = (model) => {
    setEditingId(model.id);
    setFormData({
      name: model.model_name || model.name,
      description: model.description,
      icon: model.icon || 'Brain',
      category: model.category || '',
      tags: model.tags || ''
    });
    setShowModal(true);
  };

  const handleDelete = (id) => {
    // 从前端列表中删除
    setModels(models.filter(m => m.id !== id));
    alert(t('模型已删除'));
  };

  const handleSave = async () => {
    if (!formData.name || !formData.description) {
      alert(t('请填写模型名称和描述'));
      return;
    }
    
    // 仅在本地更新（演示用）
    if (editingId) {
      setModels(models.map(m => 
        m.id === editingId ? { ...m, ...formData, model_name: formData.name } : m
      ));
      alert(t('模型已更新'));
    } else {
      const newId = Math.max(...models.map(m => m.id || 0), 0) + 1;
      setModels([...models, { 
        id: newId, 
        model_name: formData.name,
        name: formData.name,
        ...formData 
      }]);
      alert(t('模型已添加'));
    }
    setShowModal(false);
  };

  if (loading) {
    return (
      <div style={{ padding: '32px', textAlign: 'center', marginTop: 60 }}>
        <Spin />
        <p style={{ marginTop: 16 }}>{t('加载模型列表中...')}</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '32px', maxWidth: 1200, margin: '60px auto 0' }}>
      <div style={{ textAlign: 'center', marginBottom: 40 }}>
        <div style={{ fontSize: 12, fontWeight: 800, letterSpacing: '0.2em', color: '#6366f1', marginBottom: 8, textTransform: 'uppercase' }}>
          Model Square
        </div>
        <Title heading={2} style={{ margin: '0 0 8px 0' }}>{t('模型广场')}</Title>
        <Text style={{ fontSize: 16, color: '#64748b' }}>
          {t('探索我们接入的优质大语言模型，覆盖推理、编程、视频生成等多元场景')}
        </Text>
      </div>

      <div style={{ maxWidth: 500, margin: '0 auto 32px' }}>
        <Input 
          prefix={React.createElement(Search, {size:16, style:{color:'#94a3b8'}})}
          placeholder={t('搜索模型名称、功能或分类...')}
          size="large"
          value={searchQuery}
          onChange={(v) => setSearchQuery(v)}
          style={{ borderRadius: 12 }}
        />
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <Tag size="large" color="blue" style={{ padding: '6px 16px', borderRadius: 20 }}>{t('共 {{n}} 个模型', { n: models.length })}</Tag>
          <Tag size="large" color="green" style={{ padding: '6px 16px', borderRadius: 20 }}>{t('7 个分类')}</Tag>
          <Tag size="large" color="purple" style={{ padding: '6px 16px', borderRadius: 20 }}>{t('全部可用')}</Tag>
        </div>
        {isAdmin && (
          <Button type="primary" icon={React.createElement(Plus, {size:16})} onClick={handleAdd}>
            {t('新增模型')}
          </Button>
        )}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '64px 0', color: '#94a3b8' }}>
          <p>{t('暂无模型数据')}</p>
          {isAdmin && <p style={{ fontSize: 12 }}>{t('点击\"新增模型\"添加新模型')}</p>}
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 20 }}>
          {filtered.map((model) => (
            React.createElement(Card, { key: model.id, style: { borderRadius: 16, border: '1px solid #e2e8f0', cursor: 'pointer' } },
              React.createElement('div', { style: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 } },
                React.createElement('div', { style: { width: 44, height: 44, borderRadius: 12, background: categoryColors[model.category] + '15', display: 'flex', alignItems: 'center', justifyContent: 'center', color: categoryColors[model.category] } },
                  iconMap[model.icon] || React.createElement(Sparkles, {size:24})
                ),
                React.createElement('div', { style: { flex: 1 } },
                  React.createElement(Text, { strong: true, style: { fontSize: 15 } }, model.model_name || model.name),
                  React.createElement('div', null, React.createElement(Tag, { size: 'small', color: categoryColors[model.category], style: { marginTop: 2, borderRadius: 8 } }, model.category))
                ),
                isAdmin && React.createElement('div', { style: { display: 'flex', gap: 4 } },
                  React.createElement(Button, { type: 'tertiary', size: 'small', icon: React.createElement(Edit, {size:14}), onClick: () => handleEdit(model) }),
                  React.createElement(Popconfirm, {
                    title: t('确认删除？'),
                    content: t('确定删除 {{name}} 吗？', { name: model.model_name || model.name }),
                    okText: t('删除'),
                    cancelText: t('取消'),
                    onOk: () => handleDelete(model.id)
                  },
                    React.createElement(Button, { type: 'danger', size: 'small', icon: React.createElement(Trash2, {size:14}) })
                  )
                )
              ),
              React.createElement(Text, { style: { fontSize: 13, color: '#64748b', lineHeight: '1.7', display: 'block', marginBottom: 12 } }, model.description),
              React.createElement('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 6 } },
                (model.tags || '').split(',').map((tag, i) => 
                  tag.trim() && React.createElement(Tag, { key: i, size: 'small', style: { borderRadius: 6, background: '#f1f5f9', color: '#475569', border: 'none' } }, tag.trim())
                )
              )
            )
          ))}
        </div>
      )}

      <Modal
        title={editingId ? t('编辑模型') : t('新增模型')}
        visible={showModal}
        onOk={handleSave}
        onCancel={() => setShowModal(false)}
        okText={t('保存')}
        cancelText={t('取消')}
      >
        <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div>
            <label style={{display:'block', marginBottom: 4}}>{t('模型名称')}</label>
            <Input 
              value={formData.name || ''}
              onChange={(v) => setFormData({ ...formData, name: v })}
              placeholder="e.g., Kimi-K3"
            />
          </div>
          <div>
            <label style={{display:'block', marginBottom: 4}}>{t('模型描述')}</label>
            <Input.TextArea 
              value={formData.description || ''}
              onChange={(v) => setFormData({ ...formData, description: v })}
              placeholder={t('输入模型详细描述...')}
              rows={4}
            />
          </div>
          <div>
            <label style={{display:'block', marginBottom: 4}}>{t('图标')}</label>
            <select style={{width:'100%', padding:'8px', borderRadius:'4px', border:'1px solid #ddd'}}
              value={formData.icon || 'Brain'}
              onChange={(e) => setFormData({ ...formData, icon: e.target.value })}>
              <option value="Brain">Brain</option>
              <option value="Code">Code</option>
              <option value="Zap">Zap</option>
              <option value="Video">Video</option>
              <option value="Sparkles">Sparkles</option>
              <option value="FileText">FileText</option>
            </select>
          </div>
          <div>
            <label style={{display:'block', marginBottom: 4}}>{t('分类')}</label>
            <Input 
              value={formData.category || ''}
              onChange={(v) => setFormData({ ...formData, category: v })}
              placeholder={t('e.g., 推理, 开发, 视频')}
            />
          </div>
          <div>
            <label style={{display:'block', marginBottom: 4}}>{t('标签 (逗号分隔)')}</label>
            <Input 
              value={formData.tags || ''}
              onChange={(v) => setFormData({ ...formData, tags: v })}
              placeholder={t('e.g., 2.8T参数,1M上下文,开源旗舰')}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default ModelSquare;

