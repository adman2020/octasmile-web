import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';

import {
  Button,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
} from '@douyinfe/semi-ui';
import { Key, Percent, RefreshCw, Search, Trash2, Users, Plus } from 'lucide-react';
import { API, renderQuota, showError, showSuccess } from '../../helpers';

const { Title, Text } = Typography;

const formatDiscountLabel = (ratio, t) => {
  const num = Number(ratio);
  if (!Number.isFinite(num) || num <= 0) return '-';
  if (Math.abs(num - 1) < 1e-6) return t('原价 (1.0)');
  if (num < 1) {
    const fold = Number((num * 10).toFixed(2));
    return t('{{fold}}折 ({{num}})', { fold, num });
  }
  return `${num}x`;
};

const renderTokenStatus = (status, t) => {
  switch (status) {
    case 1:
      return <Tag color="green" size="small">{t("已启用")}</Tag>;
    case 2:
      return <Tag color="red" size="small">{t("已禁用")}</Tag>;
    case 3:
      return <Tag color="orange" size="small">{t("已过期")}</Tag>;
    case 4:
      return <Tag color="grey" size="small">{t("已耗尽")}</Tag>;
    default:
      return <Tag color="grey" size="small">{t("未知")}</Tag>;
  }
};

const QUICK_RATIO_KEYS = [
  { labelKey: '5折', value: 0.5 },
  { labelKey: '6折', value: 0.6 },
  { labelKey: '7折', value: 0.7 },
  { labelKey: '8折', value: 0.8 },
  { labelKey: '8.5折', value: 0.85 },
  { labelKey: '9折', value: 0.9 },
  { labelKey: '原价', value: 1.0 },
];

const AdminToken = ({ embedded = false }) => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState('tokens');
  const [keyword, setKeyword] = useState('');
  const [loading, setLoading] = useState(false);
  const [tokens, setTokens] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);

  const [groups, setGroups] = useState([]);
  const [channels, setChannels] = useState([]);
  const [allModels, setAllModels] = useState([]);

  // All token discounts overview tab
  const [allDiscounts, setAllDiscounts] = useState([]);
  const [discountsLoading, setDiscountsLoading] = useState(false);
  const [discountModelFilter, setDiscountModelFilter] = useState('');

  // Group assignment modal
  const [groupModalVisible, setGroupModalVisible] = useState(false);
  const [editingGroupToken, setEditingGroupToken] = useState(null);
  const [selectedGroup, setSelectedGroup] = useState('');
  const [crossGroupRetry, setCrossGroupRetry] = useState(false);
  const [groupSaving, setGroupSaving] = useState(false);

  // Per-token model discount modal
  const [discountModalVisible, setDiscountModalVisible] = useState(false);
  const [editingDiscountToken, setEditingDiscountToken] = useState(null);
  const [tokenDiscounts, setTokenDiscounts] = useState([]);
  const [tokenDiscountsLoading, setTokenDiscountsLoading] = useState(false);
  const [formModelName, setFormModelName] = useState('');
  const [formChannelId, setFormChannelId] = useState(0);
  const [formRatio, setFormRatio] = useState(0.8);
  const [formRemark, setFormRemark] = useState('');
  const [discountSaving, setDiscountSaving] = useState(false);

  const loadMeta = useCallback(async () => {
    try {
      const [grpRes, chRes] = await Promise.all([
        API.get('/api/group/').catch(() => null),
        API.get('/api/channel/?p=1&page_size=500').catch(() => null),
      ]);

      const groupSet = new Set(['default']);
      if (grpRes?.data?.success && Array.isArray(grpRes.data.data)) {
        grpRes.data.data.forEach((g) => {
          if (g) groupSet.add(String(g).trim());
        });
      }

      const chList = Array.isArray(chRes?.data?.data)
        ? chRes.data.data
        : chRes?.data?.data?.items || [];
      setChannels(chList);

      const modelSet = new Set();
      chList.forEach((ch) => {
        if (ch.group) {
          String(ch.group)
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean)
            .forEach((g) => groupSet.add(g));
        }
        if (ch.models) {
          String(ch.models)
            .split(',')
            .map((x) => x.trim())
            .filter(Boolean)
            .forEach((m) => modelSet.add(m));
        }
      });

      setGroups(Array.from(groupSet).sort());
      setAllModels(Array.from(modelSet).sort());
    } catch {
      // ignore meta errors
    }
  }, []);

  const fetchTokens = useCallback(
    async (targetPage = page, targetSize = pageSize) => {
      setLoading(true);
      try {
        const res = await API.get('/api/admin_token/', {
          params: {
            keyword: keyword.trim(),
            page: targetPage,
            page_size: targetSize,
          },
        });
        if (res.data?.success) {
          const d = res.data.data || {};
          setTokens(Array.isArray(d.items) ? d.items : []);
          setTotal(d.total || 0);
          setPage(d.page || targetPage);
        } else {
          showError(res.data?.message || t('获取密钥列表失败'));
        }
      } catch {
        showError(t('获取密钥列表失败'));
      } finally {
        setLoading(false);
      }
    },
    [keyword, page, pageSize],
  );

  const fetchAllDiscounts = useCallback(async () => {
    setDiscountsLoading(true);
    try {
      const res = await API.get('/api/admin_token/discounts', {
        params: { model_name: discountModelFilter.trim() },
      });
      if (res.data?.success) {
        setAllDiscounts(Array.isArray(res.data.data) ? res.data.data : []);
      } else {
        showError(res.data?.message || t('获取密钥模型折扣失败'));
      }
    } catch {
      showError(t('获取密钥模型折扣失败'));
    } finally {
      setDiscountsLoading(false);
    }
  }, [discountModelFilter]);

  useEffect(() => {
    loadMeta();
    fetchTokens(1, pageSize);
  }, []);

  useEffect(() => {
    if (activeTab === 'discounts') {
      fetchAllDiscounts();
    }
  }, [activeTab]);

  const openGroupModal = (record) => {
    setEditingGroupToken(record);
    setSelectedGroup(record.group || '');
    setCrossGroupRetry(Boolean(record.cross_group_retry));
    setGroupModalVisible(true);
  };

  const saveTokenGroup = async () => {
    if (!editingGroupToken) return;
    setGroupSaving(true);
    try {
      const res = await API.put('/api/admin_token/group', {
        id: editingGroupToken.id,
        group: selectedGroup || '',
        cross_group_retry: crossGroupRetry,
      });
      if (res.data?.success) {
        showSuccess(t('密钥用户组已更新'));
        setGroupModalVisible(false);
        fetchTokens(page, pageSize);
      } else {
        showError(res.data?.message || t('更新用户组失败'));
      }
    } catch {
      showError(t('更新用户组失败'));
    } finally {
      setGroupSaving(false);
    }
  };

  const loadTokenDiscounts = async (tokenId) => {
    setTokenDiscountsLoading(true);
    try {
      const res = await API.get('/api/admin_token/discounts', {
        params: { token_id: tokenId },
      });
      if (res.data?.success) {
        setTokenDiscounts(Array.isArray(res.data.data) ? res.data.data : []);
      }
    } finally {
      setTokenDiscountsLoading(false);
    }
  };

  const openDiscountModal = (record) => {
    setEditingDiscountToken(record);
    setFormModelName('');
    setFormChannelId(0);
    setFormRatio(0.8);
    setFormRemark('');
    setDiscountModalVisible(true);
    loadTokenDiscounts(record.id);
  };

  const saveTokenDiscount = async () => {
    if (!editingDiscountToken) return;
    const m = String(formModelName || '').trim();
    if (!m) {
      showError(t('请选择或输入模型名称（可填 * 代表全部模型）'));
      return;
    }
    const ratioNum = Number(formRatio);
    if (!Number.isFinite(ratioNum) || ratioNum <= 0 || ratioNum > 10) {
      showError(t('折扣倍率必须在 (0, 10] 之间，如 0.8 表示八折'));
      return;
    }
    setDiscountSaving(true);
    try {
      const res = await API.post('/api/admin_token/discounts', {
        token_id: editingDiscountToken.id,
        channel_id: Number(formChannelId) || 0,
        model_name: m,
        ratio: ratioNum,
        remark: formRemark.trim(),
      });
      if (res.data?.success) {
        showSuccess(t('密钥模型折扣已保存，计费即时生效'));
        setFormModelName('');
        setFormRemark('');
        await loadTokenDiscounts(editingDiscountToken.id);
        fetchTokens(page, pageSize);
        if (activeTab === 'discounts') fetchAllDiscounts();
      } else {
        showError(res.data?.message || t('保存折扣失败'));
      }
    } catch {
      showError(t('保存折扣失败'));
    } finally {
      setDiscountSaving(false);
    }
  };

  const deleteTokenDiscount = async (id, refreshTokenId = null) => {
    try {
      const res = await API.delete(`/api/admin_token/discounts/${id}`);
      if (res.data?.success) {
        showSuccess(t('已删除该模型折扣'));
        if (refreshTokenId) {
          await loadTokenDiscounts(refreshTokenId);
        }
        fetchTokens(page, pageSize);
        if (activeTab === 'discounts') fetchAllDiscounts();
      } else {
        showError(res.data?.message || t('删除失败'));
      }
    } catch {
      showError(t('删除失败'));
    }
  };

  const groupOptions = useMemo(
    () => [
      { value: '', label: t('继承所属用户组（不单独指定）') },
      ...groups.map((g) => ({ value: g, label: g })),
    ],
    [groups],
  );

  const modelOptions = useMemo(
    () => [
      { value: '*', label: t('* （全部模型通用折扣）') },
      ...allModels.map((m) => ({ value: m, label: m })),
    ],
    [allModels],
  );

  const channelOptions = useMemo(
    () => [
      { value: 0, label: t('全部渠道（默认）') },
      ...channels.map((ch) => ({ value: ch.id, label: `${ch.name} (ID: ${ch.id})` })),
    ],
    [channels],
  );

  const tokenColumns = [
    { title: 'ID', dataIndex: 'id', width: 70 },
    {
      title: t('密钥名称 / Key'),
      dataIndex: 'name',
      width: 210,
      render: (text, record) => (
        <div>
          <div className="font-medium text-slate-900">{text || t('未命名密钥')}</div>
          <div className="font-mono text-xs text-slate-500">{record.key}</div>
        </div>
      ),
    },
    {
      title: t('所属用户'),
      dataIndex: 'username',
      width: 150,
      render: (text, record) => (
        <div>
          <div className="font-medium">
            {text || '-'} <Text type="tertiary" size="small">(#{record.user_id})</Text>
          </div>
          <div className="text-xs text-slate-500">
            {t('账号组：')}{record.user_group || 'default'}
          </div>
        </div>
      ),
    },
    {
      title: t('密钥分配用户组'),
      dataIndex: 'group',
      width: 165,
      render: (g, record) => (
        <div className="flex flex-wrap items-center gap-1">
          {g ? (
            <Tag color="blue" size="small">{g}</Tag>
          ) : (
            <Tag color="grey" size="small">{t('继承')}({record.user_group || 'default'})</Tag>
          )}
          {record.cross_group_retry && (
            <Tag color="cyan" size="small">{t("跨组重试")}</Tag>
          )}
        </div>
      ),
    },
    {
      title: t('状态'),
      dataIndex: 'status',
      width: 80,
      render: (v) => renderTokenStatus(v, t),
    },
    {
      title: t('剩余 / 已用额度'),
      dataIndex: 'remain_quota',
      width: 150,
      render: (_, r) => (
        <div className="text-xs">
          <div>
            {t('剩余：')}{r.unlimited_quota ? <Tag color="teal" size="small">{t("无限")}</Tag> : renderQuota(r.remain_quota || 0, 2)}
          </div>
          <div className="text-slate-500 mt-0.5">
            {t('已用：')}{renderQuota(r.used_quota || 0, 2)}
          </div>
        </div>
      ),
    },
    {
      title: t('密钥模型折扣（优先计费）'),
      dataIndex: 'discounts',
      render: (discounts) => {
        if (!Array.isArray(discounts) || !discounts.length) {
          return <Text type="tertiary" size="small">{t("未单独设置（按默认/用户折扣）")}</Text>;
        }
        return (
          <div className="flex flex-wrap gap-1 max-w-[320px]">
            {discounts.map((d) => (
              <Tag key={d.id} color="amber" size="small">
                {d.model_name === '*' ? t('全部模型') : d.model_name}: {formatDiscountLabel(d.ratio, t)}
                {d.channel_id > 0 ? ` [${d.channel_name || '#' + d.channel_id}]` : ''}
              </Tag>
            ))}
          </div>
        );
      },
    },
    {
      title: t('操作'),
      width: 190,
      fixed: 'right',
      render: (_, record) => (
        <Space spacing="tight">
          <Button
            size="small"
            theme="light"
            icon={<Users size={13} />}
            onClick={() => openGroupModal(record)}
          >
            {t("分配分组")}
          </Button>
          <Button
            size="small"
            type="primary"
            theme="light"
            icon={<Percent size={13} />}
            onClick={() => openDiscountModal(record)}
          >
            {t("模型折扣")}
          </Button>
        </Space>
      ),
    },
  ];

  const modalDiscountColumns = [
    {
      title: t('模型'),
      dataIndex: 'model_name',
      render: (v) => (
        <Tag color="blue">{v === '*' ? t('* (全部模型)') : v}</Tag>
      ),
    },
    {
      title: t('限定渠道'),
      dataIndex: 'channel_id',
      width: 140,
      render: (v, r) => (v > 0 ? r.channel_name || t('渠道 #{{id}}', { id: v }) : t('全部渠道')),
    },
    {
      title: t('折扣倍率'),
      dataIndex: 'ratio',
      width: 120,
      render: (v) => <Tag color="amber">{formatDiscountLabel(v, t)}</Tag>,
    },
    { title: t('备注'), dataIndex: 'remark', render: (v) => v || '-' },
    {
      title: t('操作'),
      width: 120,
      render: (_, r) => (
        <Space spacing="tight">
          <Button
            size="small"
            theme="borderless"
            onClick={() => {
              setFormModelName(r.model_name);
              setFormChannelId(r.channel_id || 0);
              setFormRatio(r.ratio);
              setFormRemark(r.remark || '');
            }}
          >
            {t("编辑")}
          </Button>
          <Popconfirm
            title={t("确认删除该模型的折扣配置？")}
            onConfirm={() => deleteTokenDiscount(r.id, editingDiscountToken?.id)}
          >
            <Button size="small" type="danger" theme="borderless" icon={<Trash2 size={13} />} />
          </Popconfirm>
        </Space>
      ),
    },
  ];

  const overviewColumns = [
    { title: t('规则ID'), dataIndex: 'id', width: 75 },
    {
      title: t('所属用户'),
      dataIndex: 'username',
      width: 130,
      render: (v, r) => `${v || '-'} (#${r.user_id})`,
    },
    {
      title: t('密钥'),
      dataIndex: 'token_name',
      width: 170,
      render: (v, r) => `${v || t('未命名密钥')} (#${r.token_id})`,
    },
    {
      title: t('模型'),
      dataIndex: 'model_name',
      render: (v) => <Tag color="blue">{v === '*' ? t('* (全部模型)') : v}</Tag>,
    },
    {
      title: t('限定渠道'),
      dataIndex: 'channel_id',
      width: 140,
      render: (v, r) => (v > 0 ? r.channel_name || t('渠道 #{{id}}', { id: v }) : t('全部渠道')),
    },
    {
      title: t('折扣倍率'),
      dataIndex: 'ratio',
      width: 120,
      render: (v) => <Tag color="amber">{formatDiscountLabel(v, t)}</Tag>,
    },
    { title: t('备注'), dataIndex: 'remark', render: (v) => v || '-' },
    {
      title: t('操作'),
      width: 80,
      render: (_, r) => (
        <Popconfirm title={t("确认删除此密钥模型折扣？")} onConfirm={() => deleteTokenDiscount(r.id)}>
          <Button size="small" type="danger" theme="borderless" icon={<Trash2 size={14} />} />
        </Popconfirm>
      ),
    },
  ];

  return (
    <div className={embedded ? "space-y-4" : "mt-[60px] px-1 pb-6 space-y-4"}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Title heading={4} className="!mb-0.5">
            {t("密钥管理（用户组与模型折扣）")}
          </Title>
          <Text type="tertiary" size="small">
            {t("统一管理所有用户开通的 API 密钥，支持为每个密钥分配具体用户组与不同模型的专属折扣（计费优先按密钥折扣结算）")}
          </Text>
        </div>
        <Button
          icon={<RefreshCw size={15} />}
          loading={loading || discountsLoading}
          onClick={() => {
            loadMeta();
            fetchTokens(page, pageSize);
            if (activeTab === 'discounts') fetchAllDiscounts();
          }}
        >
          {t("刷新")}
        </Button>
      </div>

      <div className="rounded-lg bg-white shadow-sm p-4" style={{ border: "1px solid #e5e9f0" }}>
        <Tabs activeKey={activeTab} onChange={setActiveTab} type="line" className="mb-3">
          <Tabs.TabPane
            itemKey="tokens"
            tab={
              <span className="inline-flex items-center gap-1.5">
                <Key size={15} />
                {t("全部用户密钥")}
              </span>
            }
          />
          <Tabs.TabPane
            itemKey="discounts"
            tab={
              <span className="inline-flex items-center gap-1.5">
                <Percent size={15} />
                {t("密钥模型折扣总览")}
              </span>
            }
          />
        </Tabs>

        {activeTab === 'tokens' ? (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <Input
                prefix={<Search size={14} />}
                value={keyword}
                onChange={setKeyword}
                onEnterPress={() => fetchTokens(1, pageSize)}
                showClear
                placeholder={t("搜索密钥名称 / 所属用户名 / 用户组")}
                style={{ width: 280 }}
              />
              <Button type="primary" loading={loading} onClick={() => fetchTokens(1, pageSize)}>
                {t("查询")}
              </Button>
            </div>
            <Table
              columns={tokenColumns}
              dataSource={tokens}
              rowKey="id"
              loading={loading}
              size="small"
              scroll={{ x: 1200 }}
              pagination={{
                currentPage: page,
                pageSize,
                total,
                onChange: (p, ps) => {
                  setPage(p);
                  setPageSize(ps);
                  fetchTokens(p, ps);
                },
              }}
              empty={t("暂无用户密钥记录")}
            />
          </>
        ) : (
          <>
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <Select
                filter
                allowCreate
                showClear
                value={discountModelFilter || undefined}
                onChange={(v) => setDiscountModelFilter(v || '')}
                optionList={modelOptions}
                placeholder={t("按模型筛选")}
                style={{ width: 260 }}
              />
              <Button type="primary" loading={discountsLoading} onClick={fetchAllDiscounts}>
                {t("查询")}
              </Button>
            </div>
            <Table
              columns={overviewColumns}
              dataSource={allDiscounts}
              rowKey="id"
              loading={discountsLoading}
              size="small"
              pagination={{ pageSize: 20 }}
              empty={t("暂无密钥级模型折扣配置")}
            />
          </>
        )}
      </div>

      {/* Assign User Group Modal */}
      <Modal
        title={t('分配用户组 — {{name}}', { name: editingGroupToken?.name || t('未命名密钥') })}
        visible={groupModalVisible}
        onCancel={() => setGroupModalVisible(false)}
        onOk={saveTokenGroup}
        confirmLoading={groupSaving}
        okText={t("保存分组")}
        width={480}
      >
        <div className="space-y-4 py-1">
          <div className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600">
            <div>{t("所属用户：")}<strong>{editingGroupToken?.username}</strong> (#{editingGroupToken?.user_id})</div>
            <div className="mt-1 font-mono">{t('密钥：')}{editingGroupToken?.key}</div>
          </div>

          <div>
            <div className="mb-1.5 text-sm font-medium text-slate-700">{t("分配用户组")}</div>
            <Select
              filter
              allowCreate
              style={{ width: '100%' }}
              value={selectedGroup}
              onChange={(v) => setSelectedGroup(v ?? '')}
              optionList={groupOptions}
              placeholder={t("选择或输入目标用户组（留空则继承账号默认组）")}
            />
          </div>

          <div className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2">
            <div>
              <div className="text-sm font-medium text-slate-700">{t("允许跨分组重试")}</div>
              <div className="text-xs text-slate-500">{t("当前分组无可用渠道时尝试其他可用分组")}</div>
            </div>
            <Switch checked={crossGroupRetry} onChange={setCrossGroupRetry} />
          </div>
        </div>
      </Modal>

      {/* Per-token Model Discounts Modal */}
      <Modal
        title={t('密钥模型折扣 — {{name}}', { name: editingDiscountToken?.name || t('未命名密钥') })}
        visible={discountModalVisible}
        onCancel={() => setDiscountModalVisible(false)}
        footer={
          <Button type="primary" onClick={() => setDiscountModalVisible(false)}>
            {t("完成")}
          </Button>
        }
        width={820}
        style={{ maxWidth: '95vw' }}
      >
        <div className="space-y-4">
          <div className="rounded-md bg-slate-50 px-3 py-2 text-xs text-slate-600 flex flex-wrap justify-between gap-2">
            <span>
              {t('所属用户：')}<strong>{editingDiscountToken?.username}</strong> (#{editingDiscountToken?.user_id})
            </span>
            <span className="font-mono">{t('密钥：')}{editingDiscountToken?.key}</span>
            <span>{t("计费规则：优先按本密钥配置的模型折扣计费")}</span>
          </div>

          <div className="rounded-md border border-slate-200 p-3 space-y-3">
            <div className="text-sm font-semibold text-slate-800">{t("新增 / 更新模型折扣")}</div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div>
                <div className="mb-1 text-xs text-slate-500">{t("模型名称（可选择或手动输入，* 表示全部）")}</div>
                <Select
                  filter
                  allowCreate
                  style={{ width: '100%' }}
                  value={formModelName || undefined}
                  onChange={(v) => setFormModelName(v || '')}
                  optionList={modelOptions}
                  placeholder={t("选择或输入模型名")}
                />
              </div>
              <div>
                <div className="mb-1 text-xs text-slate-500">{t("限定渠道（可选）")}</div>
                <Select
                  style={{ width: '100%' }}
                  value={formChannelId}
                  onChange={(v) => setFormChannelId(Number(v) || 0)}
                  optionList={channelOptions}
                />
              </div>
              <div>
                <div className="mb-1 text-xs text-slate-500">{t("折扣倍率（0.8 = 8折，1.0 = 原价）")}</div>
                <InputNumber
                  style={{ width: '100%' }}
                  min={0.01}
                  max={10}
                  step={0.05}
                  precision={4}
                  value={formRatio}
                  onChange={(v) => setFormRatio(v)}
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-slate-500">{t("快捷折扣：")}</span>
              {QUICK_RATIO_KEYS.map((q) => (
                <Button
                  key={q.value}
                  size="small"
                  theme={Math.abs(Number(formRatio) - q.value) < 1e-6 ? 'solid' : 'light'}
                  type={Math.abs(Number(formRatio) - q.value) < 1e-6 ? 'primary' : 'tertiary'}
                  onClick={() => setFormRatio(q.value)}
                >
                  {t(q.labelKey)} ({q.value})
                </Button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Input
                value={formRemark}
                onChange={setFormRemark}
                placeholder={t("备注（可选，例如：VIP 客户专属 8 折）")}
                style={{ flex: 1, minWidth: 200 }}
              />
              <Button
                type="primary"
                theme="solid"
                icon={<Plus size={14} />}
                loading={discountSaving}
                onClick={saveTokenDiscount}
              >
                {t("保存折扣")}
              </Button>
            </div>
          </div>

          <Table
            columns={modalDiscountColumns}
            dataSource={tokenDiscounts}
            rowKey="id"
            loading={tokenDiscountsLoading}
            size="small"
            pagination={false}
            scroll={{ y: 280 }}
            empty={t("该密钥尚未设置专属模型折扣")}
          />
        </div>
      </Modal>
    </div>
  );
};

export default AdminToken;
