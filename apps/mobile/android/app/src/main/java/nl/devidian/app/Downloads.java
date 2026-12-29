package nl.devidian.app;

import android.app.DownloadManager;
import android.content.Context;
import android.net.Uri;
import android.os.Environment;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.widget.Toast;

/** Saves files of the server in the Downloads folder. */
final class Downloads implements DownloadListener {

    private final Context context;
    private final String server;

    Downloads(Context context, String server) {
        this.context = context;
        this.server = server;
    }

    @Override
    public void onDownloadStart(String url, String userAgent, String disposition, String type, long length) {
        // Files the app makes itself come through the plugin.
        if (!server.equals(ServerAddress.originOf(url))) {
            return;
        }
        String name = FileName.of(url, disposition, type);
        DownloadManager.Request request = new DownloadManager.Request(Uri.parse(url))
            .setTitle(name)
            .setMimeType(type)
            .setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED)
            .setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, name)
            .addRequestHeader("User-Agent", userAgent);
        String cookies = CookieManager.getInstance().getCookie(url);
        if (cookies != null) {
            request.addRequestHeader("Cookie", cookies);
        }
        context.getSystemService(DownloadManager.class).enqueue(request);
        Toast.makeText(context, context.getString(R.string.downloading, name), Toast.LENGTH_SHORT).show();
    }
}
