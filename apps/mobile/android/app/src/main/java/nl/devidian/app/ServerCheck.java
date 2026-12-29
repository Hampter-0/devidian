package nl.devidian.app;

import java.io.IOException;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URI;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.List;
import org.json.JSONException;
import org.json.JSONObject;

/** Finds out whether Devidian answers at an address. */
final class ServerCheck {

    private static final int TIMEOUT = 8_000;
    private static final int MOST_REDIRECTS = 3;

    private ServerCheck() {}

    /** The address where it answers, or null. */
    static String find(List<String> candidates) {
        for (String candidate : candidates) {
            try {
                String found = follow(candidate);
                if (found != null) {
                    return found;
                }
            } catch (IOException | IllegalArgumentException e) {
                // The next one may work.
            }
        }
        return null;
    }

    private static String follow(String start) throws IOException {
        String origin = start;
        for (int step = 0; step <= MOST_REDIRECTS; step++) {
            URL url = new URL(origin + "/health");
            HttpURLConnection connection = (HttpURLConnection) url.openConnection();
            connection.setInstanceFollowRedirects(false);
            connection.setConnectTimeout(TIMEOUT);
            connection.setReadTimeout(TIMEOUT);
            try {
                String location = connection.getHeaderField("Location");
                if (connection.getResponseCode() == HttpURLConnection.HTTP_OK) {
                    if (isDevidian(connection)) {
                        return origin;
                    }
                    return null;
                }
                if (location == null) {
                    return null;
                }
                String next = ServerAddress.originOf(URI.create(url.toString()).resolve(location).toString());
                // Never from a safe address to one that isn't.
                if (next == null || (origin.startsWith("https:") && next.startsWith("http:"))) {
                    return null;
                }
                origin = next;
            } finally {
                connection.disconnect();
            }
        }
        return null;
    }

    private static boolean isDevidian(HttpURLConnection connection) throws IOException {
        try (InputStream body = connection.getInputStream()) {
            byte[] start = new byte[1024];
            int length = 0;
            int read = body.read(start);
            while (read > 0) {
                length += read;
                read = body.read(start, length, start.length - length);
            }
            JSONObject report = new JSONObject(new String(start, 0, length, StandardCharsets.UTF_8));
            return report.has("status") && report.has("database");
        } catch (JSONException e) {
            return false;
        }
    }
}
