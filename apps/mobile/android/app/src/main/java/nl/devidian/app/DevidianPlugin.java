package nl.devidian.app;

import android.app.Activity;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.net.Uri;
import android.util.Base64;
import android.webkit.CookieManager;
import android.webkit.WebStorage;
import androidx.activity.result.ActivityResult;
import androidx.core.app.NotificationCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.io.IOException;
import java.io.OutputStream;
import java.util.List;
import org.json.JSONException;

/** What the pages ask of the phone, next to what the official plugins do. */
@CapacitorPlugin(name = "Devidian")
public class DevidianPlugin extends Plugin {

    private ServerStore store;

    @Override
    public void load() {
        store = new ServerStore(getContext());
    }

    @Override
    public Boolean shouldOverrideLoad(Uri url) {
        if (SignInPages.belongInApp(bridge.getWebView().getUrl(), url.toString())) {
            return false;
        }
        return null;
    }

    @PluginMethod
    public void connect(PluginCall call) {
        // Only the first screen may choose; a server can't send people to another one.
        if (store.address() != null) {
            call.reject("There is a server already");
            return;
        }
        List<String> candidates = ServerAddress.candidates(call.getString("address", ""));
        if (candidates.isEmpty()) {
            call.reject("That is not a web address.");
            return;
        }
        execute(() -> {
            String found = ServerCheck.find(candidates);
            if (found == null) {
                call.reject("Devidian doesn't answer at this address.");
                return;
            }
            store.saveAddress(found);
            call.resolve();
            restart();
        });
    }

    @PluginMethod
    public void openServer(PluginCall call) {
        MainActivity activity = (MainActivity) getActivity();
        activity.runOnUiThread(activity::openServer);
        call.resolve();
    }

    @PluginMethod
    public void leaveServer(PluginCall call) {
        FirebaseProject.leave(getContext());
        getContext().getSystemService(NotificationManager.class).cancelAll();
        store.clear();
        getActivity().runOnUiThread(() -> {
            WebStorage.getInstance().deleteAllData();
            CookieManager.getInstance().removeAllCookies((removed) -> {
                CookieManager.getInstance().flush();
                call.resolve();
                restart();
            });
        });
    }

    @PluginMethod
    public void useFirebase(PluginCall call) {
        String project = call.getData().toString();
        try {
            FirebaseProject.start(getContext(), project);
            store.saveFirebase(project);
            call.resolve();
        } catch (JSONException | IllegalArgumentException e) {
            call.reject("This Firebase project doesn't work", e);
        }
    }

    /** Firebase shows nothing while the app is open. */
    @PluginMethod
    public void showNotification(PluginCall call) {
        Intent open = new Intent(getContext(), MainActivity.class);
        String title = call.getString("title", "");
        String body = call.getString("body", "");
        String channel = getContext().getString(R.string.updates_channel);
        NotificationCompat.Builder notification = new NotificationCompat.Builder(getContext(), channel)
            .setSmallIcon(R.drawable.ic_notification)
            .setColor(getContext().getColor(R.color.accent))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(new NotificationCompat.BigTextStyle().bigText(body))
            .setAutoCancel(true)
            .setContentIntent(PendingIntent.getActivity(getContext(), 0, open, PendingIntent.FLAG_IMMUTABLE));
        getContext().getSystemService(NotificationManager.class).notify("shown", 0, notification.build());
        call.resolve();
    }

    @PluginMethod
    public void saveFile(PluginCall call) {
        Intent choose = new Intent(Intent.ACTION_CREATE_DOCUMENT)
            .addCategory(Intent.CATEGORY_OPENABLE)
            .setType(call.getString("type", "application/octet-stream"))
            .putExtra(Intent.EXTRA_TITLE, call.getString("name", "file"));
        startActivityForResult(call, choose, "writeFile");
    }

    @ActivityCallback
    private void writeFile(PluginCall call, ActivityResult result) {
        if (call == null) {
            return;
        }
        Intent chosen = result.getData();
        if (result.getResultCode() != Activity.RESULT_OK || chosen == null || chosen.getData() == null) {
            call.resolve(new JSObject().put("saved", false));
            return;
        }
        execute(() -> {
            try (OutputStream file = getContext().getContentResolver().openOutputStream(chosen.getData())) {
                file.write(Base64.decode(call.getString("data", ""), Base64.DEFAULT));
                call.resolve(new JSObject().put("saved", true));
            } catch (IOException | IllegalArgumentException e) {
                call.reject("Could not save the file", e);
            }
        });
    }

    private void restart() {
        Activity activity = getActivity();
        activity.startActivity(Intent.makeRestartActivityTask(activity.getComponentName()));
        activity.finish();
    }
}
