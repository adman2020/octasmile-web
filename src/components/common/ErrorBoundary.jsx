import React from "react";
import { useLocation } from "react-router-dom";
import { Empty, Button, Typography } from "@douyinfe/semi-ui";
import {
  IllustrationFailure,
  IllustrationFailureDark,
} from "@douyinfe/semi-illustrations";
import { withTranslation } from "react-i18next";

const { Text } = Typography;

class ErrorBoundaryInner extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    const detail = {
      message: error?.message || String(error),
      stack: error?.stack || "",
      componentStack: errorInfo?.componentStack || "",
      path: window.location?.pathname || "",
      href: window.location?.href || "",
      userAgent: navigator.userAgent,
      time: new Date().toISOString(),
    };
    console.error("[ErrorBoundary]", detail);
    window.__TOKENMIS_LAST_RENDER_ERROR__ = detail;
  }

  render() {
    if (this.state.hasError) {
      const { t } = this.props;
      const errMsg = this.state.error?.message || "";
      return (
        <div className="flex flex-col justify-center items-center h-screen p-8">
          <Empty
            image={
              <IllustrationFailure style={{ width: 250, height: 250 }} />
            }
            darkModeImage={
              <IllustrationFailureDark style={{ width: 250, height: 250 }} />
            }
            description={t("页面渲染出错，请刷新页面重试")}
          />
          {errMsg && (
            <Text
              type="tertiary"
              size="small"
              style={{
                marginTop: 8,
                maxWidth: 600,
                wordBreak: "break-all",
                textAlign: "center",
              }}
            >
              {errMsg}
            </Text>
          )}
          <Button
            theme="solid"
            type="primary"
            style={{ marginTop: 16 }}
            onClick={() => window.location.reload()}
          >
            {t("刷新页面")}
          </Button>
        </div>
      );
    }
    return this.props.children;
  }
}

const TranslatedErrorBoundary = withTranslation()(ErrorBoundaryInner);

function ErrorBoundaryWrapper(props) {
  const location = useLocation();
  return <TranslatedErrorBoundary key={location.pathname} {...props} />;
}

export default ErrorBoundaryWrapper;
