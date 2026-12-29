package nl.devidian.app;

import android.content.Context;
import com.google.firebase.FirebaseApp;
import com.google.firebase.FirebaseOptions;
import com.google.firebase.messaging.FirebaseMessaging;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Every server has a Firebase project of its own, so the app gets it from the server instead of
 * having one built in.
 */
final class FirebaseProject {

    private FirebaseProject() {}

    static void start(Context context, String json) throws JSONException {
        JSONObject project = new JSONObject(json);
        FirebaseOptions options = new FirebaseOptions.Builder()
            .setProjectId(project.getString("projectId"))
            .setGcmSenderId(project.getString("senderId"))
            .setApplicationId(project.getString("appId"))
            .setApiKey(project.getString("apiKey"))
            .build();
        FirebaseApp current = current(context);
        if (current != null && current.getOptions().equals(options)) {
            return;
        }
        if (current != null) {
            current.delete();
        }
        FirebaseApp.initializeApp(context, options);
    }

    /** Messages of the server they leave don't belong here anymore. */
    static void leave(Context context) {
        if (current(context) != null) {
            FirebaseMessaging.getInstance().setAutoInitEnabled(false);
            FirebaseMessaging.getInstance().deleteToken();
        }
    }

    private static FirebaseApp current(Context context) {
        for (FirebaseApp app : FirebaseApp.getApps(context)) {
            if (app.getName().equals(FirebaseApp.DEFAULT_APP_NAME)) {
                return app;
            }
        }
        return null;
    }
}
