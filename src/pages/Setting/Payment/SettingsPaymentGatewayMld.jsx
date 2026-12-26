import React, { useEffect, useRef, useState } from 'react';
import { Banner, Button, Col, Form, Row, Spin, Typography } from '@douyinfe/semi-ui';
import { Copy, Info, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { API, copy, removeTrailingSlash, showError, showSuccess, toBoolean } from '../../../helpers';

const { Text } = Typography;

export default function SettingsPaymentGatewayMld(props) {
  const { t } = useTranslation();
  const sectionTitle = props.hideSectionTitle ? undefined : t('码立得开放支付设置 (V1.0)');
  const [loading, setLoading] = useState(false);
  const [fetchingRate, setFetchingRate] = useState(false);
  const formApiRef = useRef(null);
  const [inputs, setInputs] = useState({
    MldPayEnabled: false,
    MldApiUrl: 'https://quickly8.com',
    MldAppId: '',
    MldAppSecret: '',
    MldNotifySecret: '',
    MldUnitPrice: 6.71,
    MldMinAmount: 1.0,
  });

  useEffect(() => {
    if (props.options && formApiRef.current) {
      const next = {
        MldPayEnabled: toBoolean(props.options.MldPayEnabled),
        MldApiUrl: props.options.MldApiUrl || 'https://quickly8.com',
        MldAppId: props.options.MldAppId || '',
        MldAppSecret: '',
        MldNotifySecret: '',
        MldUnitPrice:
          props.options.MldUnitPrice !== undefined && props.options.MldUnitPrice !== ''
            ? parseFloat(props.options.MldUnitPrice)
            : 7.2,
        MldMinAmount:
          props.options.MldMinAmount !== undefined && props.options.MldMinAmount !== ''
            ? parseFloat(props.options.MldMinAmount)
            : 1.0,
      };
      setInputs(next);
      formApiRef.current.setValues(next);
    }
  }, [props.options]);

  const notifyUrl = `${removeTrailingSlash(
    props.options?.CustomCallbackAddress ||
      props.options?.ServerAddress ||
      window.location.origin,
  )}/api/pay/mld/notify`;

  const handleFetchLiveRate = async () => {
    setFetchingRate(true);
    try {
      const res = await API.get('/api/topup/mld/live-rate');
      if (res.data?.success && res.data.data?.rate > 0) {
        const rate = Number(res.data.data.rate);
        const next = { ...inputs, MldUnitPrice: rate };
        setInputs(next);
        formApiRef.current?.setValue('MldUnitPrice', rate);
        showSuccess(
          t('已获取实时汇率：1 USD = ¥{{rate}}（来源：{{source}}，请点击下方保存生效）', { rate, source: res.data.data.source }),
        );
      } else {
        showError(res.data?.message || t('获取实时汇率失败'));
      }
    } catch {
      showError(t('获取实时汇率失败'));
    } finally {
      setFetchingRate(false);
    }
  };

  const handleSave = async () => {
    const rate = Number(inputs.MldUnitPrice);
    if (!Number.isFinite(rate) || rate <= 0) {
      showError(t('充值汇率必须大于 0（例如 6.71 或 7.20）'));
      return;
    }
    setLoading(true);
    try {
      const opts = [
        { key: 'MldPayEnabled', value: String(Boolean(inputs.MldPayEnabled)) },
        { key: 'MldApiUrl', value: removeTrailingSlash(String(inputs.MldApiUrl || '').trim()) },
        { key: 'MldAppId', value: String(inputs.MldAppId || '').trim() },
        { key: 'MldUnitPrice', value: String(rate) },
        { key: 'MldMinAmount', value: String(inputs.MldMinAmount || 1) },
      ];
      if (inputs.MldAppSecret && String(inputs.MldAppSecret).trim() !== '') {
        opts.push({ key: 'MldAppSecret', value: String(inputs.MldAppSecret).trim() });
      }
      if (inputs.MldNotifySecret && String(inputs.MldNotifySecret).trim() !== '') {
        opts.push({ key: 'MldNotifySecret', value: String(inputs.MldNotifySecret).trim() });
      }
      const results = await Promise.all(
        opts.map((opt) => API.put('/api/option/', { key: opt.key, value: opt.value })),
      );
      const errs = results.filter((r) => !r.data?.success);
      if (errs.length > 0) {
        errs.forEach((r) => showError(r.data?.message || t('更新失败')));
      } else {
        showSuccess(t('码立得支付 V1.0 设置已更新'));
        props.refresh && props.refresh();
      }
    } catch {
      showError(t('更新失败'));
    } finally {
      setLoading(false);
    }
  };

  const sampleUsd =
    Number(inputs.MldUnitPrice) > 0 ? (100 / Number(inputs.MldUnitPrice)).toFixed(2) : '0.00';

  return (
    <Spin spinning={loading}>
      <Form
        initValues={inputs}
        onValueChange={(v) => setInputs(v)}
        getFormApi={(api) => (formApiRef.current = api)}
      >
        <Form.Section text={sectionTitle}>
          <Banner
            type='info'
            icon={<Info size={16} />}
            description={
              <div className='flex flex-wrap items-center gap-2 text-xs'>
                <span>{t('V1.0 异步回调地址（需在码立得预先登记）：')}</span>
                <Text code>{notifyUrl}</Text>
                <Button
                  size='small'
                  theme='borderless'
                  icon={<Copy size={13} />}
                  onClick={async () => {
                    await copy(notifyUrl);
                    showSuccess(t('回调地址已复制'));
                  }}
                >
                  {t('复制')}
                </Button>
                <span className='text-slate-500'>
                  {t('（微信支付人民币，按下方汇率自动折算为美元 USD 额度入账）')}
                </span>
              </div>
            }
            style={{ marginBottom: 16 }}
          />
          <Row gutter={16}>
            <Col xs={24} sm={12} md={6}>
              <Form.Switch field='MldPayEnabled' label={t('启用码立得在线支付')} />
            </Col>
            <Col xs={24} sm={12} md={10}>
              <Form.Input
                field='MldApiUrl'
                label={t('码立得开放接口地址')}
                placeholder={t('https://quickly8.com（自动拼接 /openapi/pay/{create,query,close}）')}
              />
            </Col>
            <Col xs={24} sm={12} md={8}>
              <Form.Input field='MldAppId' label={t('应用编号 (X-App-Id)')} placeholder={t('例如：OCTASMILE_NATIVE')} />
            </Col>
          </Row>
          <Row gutter={16} style={{ marginTop: 12 }}>
            <Col xs={24} sm={12} md={6}>
              <Form.Input
                field='MldAppSecret'
                label={t('下单/查单/关单密钥')}
                type='password'
                placeholder={t('OctaSmile → 码立得方向密钥（留空不变）')}
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.Input
                field='MldNotifySecret'
                label={t('支付通知验签密钥')}
                type='password'
                placeholder={t('码立得 → OctaSmile方向独立密钥（留空不变）')}
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.InputNumber
                field='MldUnitPrice'
                label={t('充值汇率（人民币元 / $1 USD）')}
                min={0.01}
                precision={4}
                placeholder={t('例如：6.71 或 7.20')}
                extraText={t('示例：微信支付 ¥100.00 → 账户入账 ${{usd}} USD', { usd: sampleUsd })}
                style={{ width: '100%' }}
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Form.InputNumber
                field='MldMinAmount'
                label={t('最低充值金额（人民币元）')}
                min={0.01}
                precision={2}
                placeholder={t('例如：1.00')}
                style={{ width: '100%' }}
              />
            </Col>
          </Row>
          <div className='flex flex-wrap items-center gap-3' style={{ marginTop: 16 }}>
            <Button type='primary' theme='solid' onClick={handleSave}>
              {t('更新码立得支付设置')}
            </Button>
            <Button
              icon={<RefreshCw size={14} />}
              loading={fetchingRate}
              onClick={handleFetchLiveRate}
            >
              {t('获取实时 USD/CNY 汇率')}
            </Button>
          </div>
        </Form.Section>
      </Form>
    </Spin>
  );
}
