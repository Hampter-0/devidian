package nl.devidian.app;

import android.os.Handler;
import android.os.Looper;
import android.webkit.WebView;
import com.getcapacitor.Bridge;
import com.getcapacitor.WebViewListener;

/** Opens the server, and tells when that takes too long instead of showing nothing. */
final class ServerPage extends WebViewListener {

    private static final long PATIENCE = 10_000;

    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable giveUp = this::showError;
    private final Bridge bridge;
    private final WebView webView;
    private boolean failed = false;

    ServerPage(Bridge bridge) {
        this.bridge = bridge;
        webView = bridge.getWebView();
    }

    void open() {
        webView.loadUrl(bridge.getServerUrl());
        expect();
    }

    void expect() {
        handler.removeCallbacks(giveUp);
        handler.postDelayed(giveUp, PATIENCE);
    }

    void stop() {
        handler.removeCallbacks(giveUp);
    }

    @Override
    public void onPageStarted(WebView view) {
        handler.removeCallbacks(giveUp);
    }

    @Override
    public void onPageLoaded(WebView view) {
        if (bridge.getErrorUrl().equals(view.getUrl())) {
            failed = true;
            return;
        }
        // Going back must not end up at the page about the connection.
        if (failed) {
            view.clearHistory();
            failed = false;
        }
    }

    private void showError() {
        webView.stopLoading();
        webView.loadUrl(bridge.getErrorUrl());
    }
}
