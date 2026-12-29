package nl.devidian.app;

import android.os.Bundle;
import android.webkit.CookieManager;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.getcapacitor.CapConfig;
import com.getcapacitor.Logger;
import java.io.BufferedReader;
import java.io.File;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.stream.Collectors;
import org.json.JSONException;
import org.json.JSONObject;

public class MainActivity extends BridgeActivity {

    private static final String CONFIG = "capacitor.config.json";

    private ServerPage page;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        SplashScreen.installSplashScreen(this);
        registerPlugin(DevidianPlugin.class);
        String address = new ServerStore(this).address();
        if (address != null) {
            config = configFor(address);
        }
        super.onCreate(savedInstanceState);
        if (address != null && getBridge() != null) {
            getBridge().getWebView().setDownloadListener(new Downloads(this, address));
            page = new ServerPage(getBridge());
            getBridge().addWebViewListener(page);
            page.expect();
        }
    }

    @Override
    public void onPause() {
        super.onPause();
        // Otherwise someone who closes the app right after signing in is signed out again.
        CookieManager.getInstance().flush();
    }

    @Override
    public void onDestroy() {
        if (page != null) {
            page.stop();
        }
        super.onDestroy();
    }

    void openServer() {
        if (page != null) {
            page.open();
        }
    }

    // Capacitor reads the address of a server from a file, and the one in the app can't change.
    private CapConfig configFor(String address) {
        try (BufferedReader builtIn = new BufferedReader(new InputStreamReader(getAssets().open(CONFIG)))) {
            JSONObject values = new JSONObject(builtIn.lines().collect(Collectors.joining("\n")));
            values.put("server", new JSONObject().put("url", address).put("errorPath", "error.html"));
            File file = new File(getFilesDir(), CONFIG);
            Files.write(file.toPath(), values.toString().getBytes(StandardCharsets.UTF_8));
            return CapConfig.loadFromFile(this, getFilesDir().getPath());
        } catch (IOException | JSONException e) {
            Logger.error("Could not use the address of the server", e);
            return null;
        }
    }
}
