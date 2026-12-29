package nl.devidian.app;

import android.content.Context;
import android.content.SharedPreferences;

/** Remembers which server this phone uses, and its Firebase project. */
final class ServerStore {

    private static final String ADDRESS = "address";
    private static final String FIREBASE = "firebase";

    private final SharedPreferences values;

    ServerStore(Context context) {
        values = context.getSharedPreferences("server", Context.MODE_PRIVATE);
    }

    String address() {
        return values.getString(ADDRESS, null);
    }

    void saveAddress(String address) {
        values.edit().putString(ADDRESS, address).commit();
    }

    String firebase() {
        return values.getString(FIREBASE, null);
    }

    void saveFirebase(String json) {
        values.edit().putString(FIREBASE, json).apply();
    }

    void clear() {
        values.edit().clear().commit();
    }
}
