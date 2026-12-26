/*
Copyright (C) 2026 Freetoken

Enhanced TopupHistoryModal with username column, custom date range, Excel export, and per-page amount summaries
*/
import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  Modal, Table, Badge, Typography, Toast, Empty, Button, Input, Tag, Tabs, TabPane, DatePicker, Select,
} from '@douyinfe/semi-ui';
import { IllustrationNoResult, IllustrationNoResultDark } from '@douyinfe/semi-illustrations';
import { Coins, Building2, Download, RotateCcw } from 'lucide-react';
import { IconSearch, IconUpload } from '@douyinfe/semi-icons';
import dayjs from 'dayjs';
import { API, timestamp2string } from '../../../helpers';
import { isAdmin } from '../../../helpers/utils';
import { useIsMobile } from '../../../hooks/common/useIsMobile';

const { Text } = Typography;

const STATUS_CONFIG = {
  success: { type: 'success', key: '成功' },
  pending: { type: 'warning', key: '待支付' },
  closed: { type: 'tertiary', key: '已关闭' },
  failed: { type: 'danger', key: '失败' },
  expired: { type: 'danger', key: '已过期' },
  proof_uploaded: { type: 'primary', key: '待审核' },
  rejected: { type: 'danger', key: '已驳回' },
};

const PAYMENT_METHOD_MAP = {
  stripe: 'Stripe', creem: 'Creem', waffo: 'Waffo', alipay: '支付宝',
  wxpay: '微信', wechat: '微信', WECHAT_NATIVE: '微信', corporate: '对公打款', redemption: '兑换码',
};

const formatUsd = (val) => {
  const n = Number(val || 0);
  if (!Number.isFinite(n) || n <= 0) return '$0.00';
  if (n < 0.01) return `$${n.toFixed(4)}`;
  return `$${n.toFixed(2)}`;
};

const effectivePaid = (r) => {
  const ap = Number(r?.actual_paid || 0);
  if (ap > 0) return ap;
  const calc = Number(r?.money || 0) + Number(r?.fee || 0) - Number(r?.discount_amount || 0);
  return calc > 0 ? calc : 0;
};

const effectiveCredited = (r) => {
  const c = Number(r?.credited_amount || 0);
  if (c > 0) return c;
  if (r?.payment_provider === 'mld' && Number(r?.money || 0) > 0) return Number(r.money);
  return Number(r?.amount || 0);
};

const computeLocalSummary = (rows) => {
  const s = {
    count: 0, success_count: 0, total_money: 0, total_actual_paid: 0,
    total_credited_amount: 0, success_money: 0, success_actual_paid: 0, success_credited_amount: 0,
  };
  (rows || []).forEach((r) => {
    if (!r) return;
    const m = Number(r.money || 0), p = effectivePaid(r), c = effectiveCredited(r);
    s.count += 1; s.total_money += m; s.total_actual_paid += p; s.total_credited_amount += c;
    if (String(r.status || '').toLowerCase() === 'success') {
      s.success_count += 1; s.success_money += m; s.success_actual_paid += p; s.success_credited_amount += c;
    }
  });
  return s;
};

const resolvePresetRange = (preset) => {
  const now = dayjs();
  switch (preset) {
    case 'today': return [now.startOf('day').toDate(), now.endOf('day').toDate()];
    case 'yesterday': { const y = now.subtract(1, 'day'); return [y.startOf('day').toDate(), y.endOf('day').toDate()]; }
    case '7d': return [now.subtract(6, 'day').startOf('day').toDate(), now.endOf('day').toDate()];
    case 'month': return [now.startOf('month').toDate(), now.endOf('day').toDate()];
    case '30d': return [now.subtract(29, 'day').startOf('day').toDate(), now.endOf('day').toDate()];
    default: return null;
  }
};

const TopupHistoryModal = ({ visible, onCancel, t }) => {
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [topups, setTopups] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [timePreset, setTimePreset] = useState('all');
  const [dateRange, setDateRange] = useState(null);
  const [pageSummary, setPageSummary] = useState(null);
  const [overallSummary, setOverallSummary] = useState(null);
  const [activeTab, setActiveTab] = useState('all');
  const [corporateTopups, setCorporateTopups] = useState([]);
  const [corpLoading, setCorpLoading] = useState(false);
  const isMobile = useIsMobile();
  const userIsAdmin = useMemo(() => isAdmin(), []);

  const buildFilterParams = useCallback(() => {
    const params = {};
    if (keyword.trim()) params.keyword = keyword.trim();
    if (statusFilter) params.status = statusFilter;
    if (Array.isArray(dateRange) && dateRange.length === 2 && dateRange[0] && dateRange[1]) {
      params.start_timestamp = Math.floor(dayjs(dateRange[0]).valueOf() / 1000);
      params.end_timestamp = Math.floor(dayjs(dateRange[1]).valueOf() / 1000);
    }
    return params;
  }, [keyword, statusFilter, dateRange]);

  const loadTopups = useCallback(async (currentPage, currentPageSize) => {
    setLoading(true);
    try {
      const base = userIsAdmin ? '/api/user/topup' : '/api/user/topup/self';
      const res = await API.get(base, { params: { p: currentPage, page_size: currentPageSize, ...buildFilterParams() } });
      const { success, message, data } = res.data;
      if (success) {
        const items = data?.items || [];
        setTopups(items);
        setTotal(data?.total || 0);
        setPageSummary(data?.page_summary || computeLocalSummary(items));
        setOverallSummary(data?.summary || null);
      } else {
        Toast.error({ content: message || t('加载失败') });
      }
    } catch {
      Toast.error({ content: t('加载账单失败') });
    } finally {
      setLoading(false);
    }
  }, [userIsAdmin, buildFilterParams, t]);

  const loadCorporateTopups = useCallback(async () => {
    setCorpLoading(true);
    try {
      const endpoint = userIsAdmin ? '/api/admin/corporate-topup' : '/api/corporate-topup/self';
      const res = await API.get(endpoint);
      if (res.data?.success) setCorporateTopups(Array.isArray(res.data.data) ? res.data.data : []);
    } catch { /* ignore */ } finally {
      setCorpLoading(false);
    }
  }, [userIsAdmin]);

  useEffect(() => {
    if (visible) {
      loadTopups(page, pageSize);
      loadCorporateTopups();
    }
  }, [visible, page, pageSize, loadTopups, loadCorporateTopups]);

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const res = await API.get('/api/user/topup/export', { params: buildFilterParams(), responseType: 'blob' });
      const blob = new Blob([res.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      let filename = `topup_bills_${dayjs().format('YYYYMMDD_HHmmss')}.xlsx`;
      const disp = res.headers?.['content-disposition'];
      if (disp) { const m = disp.match(/filename="?([^"]+)"?/i); if (m && m[1]) filename = m[1]; }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = filename; document.body.appendChild(a); a.click();
      document.body.removeChild(a); URL.revokeObjectURL(url);
      Toast.success({ content: t('充值账单 Excel 已导出') });
    } catch {
      Toast.error({ content: t('导出 Excel 失败，请重试') });
    } finally {
      setExporting(false);
    }
  };

  const handleAdminComplete = async (tradeNo) => {
    try {
      const res = await API.post('/api/user/topup/complete', { trade_no: tradeNo });
      if (res.data?.success) { Toast.success({ content: t('补单成功') }); await loadTopups(page, pageSize); }
      else Toast.error({ content: res.data?.message || t('补单失败') });
    } catch { Toast.error({ content: t('补单失败') }); }
  };

  const confirmAdminComplete = (tradeNo) => {
    Modal.confirm({
      title: t('确认补单'),
      content: t('是否将该订单标记为成功并为用户入账？'),
      onOk: () => handleAdminComplete(tradeNo),
    });
  };

  const renderStatusBadge = (status) => {
    const config = STATUS_CONFIG[status] || { type: 'primary', key: status };
    return <span className='flex items-center gap-2'><Badge dot type={config.type} /><span>{t(config.key)}</span></span>;
  };

  const renderPaymentMethod = (pm) => <Text>{PAYMENT_METHOD_MAP[pm] ? t(PAYMENT_METHOD_MAP[pm]) : pm || '-'}</Text>;

  const isSubscriptionTopup = (record) => Number(record?.amount || 0) === 0 && (record?.trade_no || '').toLowerCase().startsWith('sub');

  const activePageSummary = useMemo(() => pageSummary || computeLocalSummary(topups), [pageSummary, topups]);

  const columns = useMemo(() => {
    const baseColumns = [
      ...(userIsAdmin ? [
        { title: t('用户ID'), dataIndex: 'user_id', key: 'user_id', width: 75, render: (v) => <Text>{v ?? '-'}</Text> },
        { title: t('用户名称'), dataIndex: 'username', key: 'username', width: 130, render: (v) => <Text strong>{v || '-'}</Text> },
      ] : []),
      { title: t('订单号'), dataIndex: 'trade_no', key: 'trade_no', width: 230, render: (text) => <Text copyable>{text}</Text> },
      { title: t('支付方式'), dataIndex: 'payment_method', key: 'payment_method', width: 85, render: renderPaymentMethod },
      { title: t('支付金额'), dataIndex: 'money', key: 'money', width: 100, render: (m) => <Text type='danger'>¥{Number(m || 0).toFixed(2)}</Text> },
      { title: t('手续费'), dataIndex: 'fee', key: 'fee', width: 80, render: (f) => Number(f || 0) > 0 ? <Text type='warning'>¥{Number(f).toFixed(2)}</Text> : <Text type='tertiary'>-</Text> },
      { title: t('折扣'), dataIndex: 'discount_amount', key: 'discount_amount', width: 80, render: (d) => Number(d || 0) > 0 ? <Text type='success'>-¥{Number(d).toFixed(2)}</Text> : <Text type='tertiary'>-</Text> },
      { title: t('实付金额'), dataIndex: 'actual_paid', key: 'actual_paid', width: 100, render: (_, r) => { const v = effectivePaid(r); return v > 0 ? <Text strong type='danger'>¥{v.toFixed(2)}</Text> : <Text type='tertiary'>-</Text>; } },
      {
        title: t('到账额度'), dataIndex: 'credited_amount', key: 'credited_amount', width: 110,
        render: (_, r) => {
          if (isSubscriptionTopup(r)) return <Tag color='purple' shape='circle' size='small'>{t('订阅套餐')}</Tag>;
          const v = effectiveCredited(r);
          return v > 0 ? <span className='inline-flex items-center gap-1'><Coins size={14} className='text-emerald-600' /><Text strong style={{ color: '#10b981' }}>{formatUsd(v)}</Text></span> : <Text type='tertiary'>-</Text>;
        },
      },
      { title: t('状态'), dataIndex: 'status', key: 'status', width: 90, render: renderStatusBadge },
      { title: t('备注'), dataIndex: 'remark', key: 'remark', width: 150, render: (rm) => rm ? <Text style={{ fontSize: 12, maxWidth: 140 }} ellipsis={{ showTooltip: true }}>{rm}</Text> : <Text type='tertiary'>-</Text> },
    ];
    if (userIsAdmin) {
      baseColumns.push({
        title: t('操作'), key: 'action', width: 85,
        render: (_, r) => r.status === 'pending' ? <Button size='small' type='primary' theme='outline' onClick={() => confirmAdminComplete(r.trade_no)}>{t('补单')}</Button> : null,
      });
    }
    baseColumns.push({ title: t('创建时间'), dataIndex: 'create_time', key: 'create_time', width: 165, render: (tm) => timestamp2string(tm) });
    return baseColumns;
  }, [t, userIsAdmin]);

  const corporateColumns = useMemo(() => [
    ...(userIsAdmin ? [{ title: t('用户名称'), dataIndex: 'username', key: 'username', render: (v, r) => <Text strong>{v || `#${r.user_id}`}</Text> }] : []),
    { title: t('订单号'), dataIndex: 'id', key: 'id', render: (id) => <Text>CT-{String(id).padStart(6, '0')}</Text> },
    { title: t('打款金额'), dataIndex: 'amount', key: 'amount', render: (a) => <Text strong type='danger'>¥{Number(a || 0).toFixed(2)}</Text> },
    { title: t('到账额度'), dataIndex: 'credited_quota', key: 'credited_quota', render: (q) => q ? <Text style={{ color: '#10b981' }}>{q}</Text> : <Text type='tertiary'>-</Text> },
    { title: t('凭证'), dataIndex: 'proof_url', key: 'proof_url', render: (url) => url ? <Button size='small' theme='borderless' icon={<IconUpload size={14} />} onClick={() => window.open(url, '_blank')}>{t('查看')}</Button> : <Text type='tertiary'>{t('未上传')}</Text> },
    {
      title: t('状态'), dataIndex: 'status', key: 'status',
      render: (status) => {
        const m = { '0': { type: 'warning', key: '待上传凭证' }, '4': { type: 'primary', key: '待审核' }, '1': { type: 'success', key: '已到账' }, '5': { type: 'danger', key: '已驳回' } };
        const cfg = m[String(status)] || { type: 'primary', key: String(status) };
        return <span className='flex items-center gap-2'><Badge dot type={cfg.type} /><span>{t(cfg.key)}</span></span>;
      },
    },
    { title: t('驳回原因'), dataIndex: 'reject_reason', key: 'reject_reason', render: (r) => r ? <Text type='danger' style={{ fontSize: 12 }}>{r}</Text> : <Text type='tertiary'>-</Text> },
    { title: t('申请时间'), dataIndex: 'created_at', key: 'created_at', render: (tm) => tm ? tm.slice(0, 19).replace('T', ' ') : '-' },
  ], [t, userIsAdmin]);

  return (
    <Modal title={t('充值账单')} visible={visible} onCancel={onCancel} footer={null} width={isMobile ? '98vw' : 1220} style={{ maxWidth: '96vw' }}>
      <Tabs type='button' activeKey={activeTab} onChange={setActiveTab} style={{ marginBottom: 12 }}>
        <TabPane tab={t('在线充值')} itemKey='all' />
        <TabPane tab={<span className='flex items-center gap-1'><Building2 size={14} />{t('对公打款')}</span>} itemKey='corporate' />
      </Tabs>

      {activeTab === 'all' && (
        <>
          <div className='mb-3 flex flex-wrap items-center gap-2'>
            <Input prefix={<IconSearch />} placeholder={userIsAdmin ? t('搜索订单号 / 用户名称') : t('订单号')} value={keyword} onChange={(v) => { setKeyword(v); setPage(1); }} showClear style={{ width: isMobile ? '100%' : 210 }} />
            <Select
              value={timePreset}
              onChange={(val) => { setTimePreset(val); setDateRange(val === 'all' ? null : (val === 'custom' ? dateRange : resolvePresetRange(val))); setPage(1); }}
              style={{ width: 112 }}
              optionList={[
                { value: 'all', label: t('全部时间') }, { value: 'today', label: t('今日') }, { value: 'yesterday', label: t('昨日') },
                { value: '7d', label: t('近 7 天') }, { value: 'month', label: t('本月') }, { value: '30d', label: t('近 30 天') }, { value: 'custom', label: t('自定义') },
              ]}
            />
            <DatePicker
              type='dateTimeRange'
              value={dateRange}
              onChange={(val) => {
                if (!val || val.length !== 2 || !val[0] || !val[1]) { setDateRange(null); setTimePreset('all'); }
                else { setDateRange(val); setTimePreset('custom'); }
                setPage(1);
              }}
              placeholder={[t('开始时间'), t('结束时间')]}
              style={{ width: isMobile ? '100%' : 350 }}
            />
            <Select
              value={statusFilter}
              onChange={(v) => { setStatusFilter(v || ''); setPage(1); }}
              style={{ width: 112 }}
              optionList={[
                { value: '', label: t('全部状态') }, { value: 'success', label: t('成功') }, { value: 'pending', label: t('待支付') },
                { value: 'closed', label: t('已关闭') }, { value: 'failed', label: t('失败') },
              ]}
            />
            <Button icon={<RotateCcw size={14} />} type='tertiary' theme='light' onClick={() => { setKeyword(''); setStatusFilter(''); setTimePreset('all'); setDateRange(null); setPage(1); }}>{t('重置')}</Button>
            {userIsAdmin && (
              <Button type='primary' theme='solid' icon={<Download size={14} />} loading={exporting} onClick={handleExportExcel}>{t('导出 Excel')}</Button>
            )}
          </div>

          <div className='mb-3 rounded-lg px-3.5 py-2.5 text-xs flex flex-col gap-1.5' style={{ backgroundColor: '#f8fafc', border: '1px solid #e2e8f0' }}>
            <div className='flex flex-wrap items-center gap-x-5 gap-y-1'>
              <span className='font-semibold text-slate-700'>{t('本页汇总（第 {{page}} 页）：', { page })}</span>
              <span className='text-slate-600'>{t('订单数')} <strong className='text-slate-900'>{activePageSummary.count}</strong> {t('笔（成功')} <strong className='text-emerald-600'>{activePageSummary.success_count}</strong> {t('笔）')}</span>
              <span className='text-slate-600'>{t('支付金额')} <strong className='text-red-500'>¥{Number(activePageSummary.total_money || 0).toFixed(2)}</strong></span>
              <span className='text-slate-600'>{t('实付金额')} <strong className='text-red-500'>¥{Number(activePageSummary.total_actual_paid || 0).toFixed(2)}</strong></span>
              <span className='text-slate-600'>{t('成功实付')} <strong className='text-emerald-700'>¥{Number(activePageSummary.success_actual_paid || 0).toFixed(2)}</strong></span>
              <span className='text-slate-600'>{t('成功到账')} <strong className='text-emerald-600'>{formatUsd(activePageSummary.success_credited_amount)}</strong></span>
            </div>
            {overallSummary && (
              <div className='flex flex-wrap items-center gap-x-5 gap-y-1 pt-1 border-t border-slate-200/80'>
                <span className='font-semibold text-slate-700'>{t('筛选总计（全部页）：')}</span>
                <span className='text-slate-600'>{t('共')} <strong className='text-slate-900'>{overallSummary.count}</strong> {t('笔（成功')} <strong className='text-emerald-600'>{overallSummary.success_count}</strong> {t('笔）')}</span>
                <span className='text-slate-600'>{t('总支付')} <strong className='text-red-500'>¥{Number(overallSummary.total_money || 0).toFixed(2)}</strong></span>
                <span className='text-slate-600'>{t('成功实付')} <strong className='text-emerald-700'>¥{Number(overallSummary.success_actual_paid || 0).toFixed(2)}</strong></span>
                <span className='text-slate-600'>{t('成功到账')} <strong className='text-emerald-600'>{formatUsd(overallSummary.success_credited_amount)}</strong></span>
              </div>
            )}
          </div>

          <Table
            columns={columns} dataSource={topups} loading={loading} rowKey='id'
            pagination={{ currentPage: page, pageSize, total, showSizeChanger: true, pageSizeOpts: [10, 20, 50, 100], onPageChange: setPage, onPageSizeChange: (ps) => { setPageSize(ps); setPage(1); } }}
            size='small' scroll={{ x: 1320 }}
            empty={<Empty image={<IllustrationNoResult style={{ width: 150, height: 150 }} />} darkModeImage={<IllustrationNoResultDark style={{ width: 150, height: 150 }} />} description={t('暂无充值记录')} style={{ padding: 30 }} />}
          />
        </>
      )}

      {activeTab === 'corporate' && (
        <Table
          columns={corporateColumns} dataSource={corporateTopups} loading={corpLoading} rowKey='id'
          pagination={{ pageSize: 10 }} size='small'
          empty={<Empty image={<IllustrationNoResult style={{ width: 150, height: 150 }} />} darkModeImage={<IllustrationNoResultDark style={{ width: 150, height: 150 }} />} description={t('暂无对公打款记录')} style={{ padding: 30 }} />}
        />
      )}
    </Modal>
  );
};

export default TopupHistoryModal;
