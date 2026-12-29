package nl.devidian.app;

import android.app.Application;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import com.getcapacitor.Logger;
import org.json.JSONException;

public class DevidianApp extends Application {

    @Override
    public void onCreate() {
        super.onCreate();
        NotificationChannel updates = new NotificationChannel(
            getString(R.string.updates_channel),
            getString(R.string.updates_name),
            NotificationManager.IMPORTANCE_HIGH
        );
        getSystemService(NotificationManager.class).createNotificationChannel(updates);
        startFirebase();
    }

    // Here, as a message can start the app without opening it.
    private void startFirebase() {
        String project = new ServerStore(this).firebase();
        if (project == null) {
            return;
        }
        try {
            FirebaseProject.start(this, project);
        } catch (JSONException | IllegalArgumentException e) {
            Logger.error("Could not start Firebase", e);
        }
    }
}
