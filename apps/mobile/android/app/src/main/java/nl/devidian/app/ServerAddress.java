package nl.devidian.app;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.regex.Pattern;

/** Reads what someone types as the address of their server. */
final class ServerAddress {

    private static final Pattern SCHEME = Pattern.compile("^[a-z][a-z0-9+.-]*://.*", Pattern.CASE_INSENSITIVE);
    private static final Pattern AT_HOME = Pattern.compile(
        "[^.]+|.*\\.(local|lan|home|internal)|(10|127|192\\.168|172\\.(1[6-9]|2\\d|3[01]))(\\.\\d+){2,3}"
    );

    private ServerAddress() {}

    /** The addresses to try, best first. Empty when it is no address of a website. */
    static List<String> candidates(String typed) {
        String text = typed.trim();
        List<String> found = new ArrayList<>();
        if (SCHEME.matcher(text).matches()) {
            add(found, text);
            return found;
        }
        add(found, "https://" + text);
        // Only inside someone's own network, as the way there can be listened to.
        if (!found.isEmpty() && AT_HOME.matcher(URI.create(found.get(0)).getHost()).matches()) {
            add(found, "http://" + text);
        }
        return found;
    }

    /** The scheme, host and port of an address, or null when it isn't of a website. */
    static String originOf(String address) {
        try {
            URI uri = new URI(address);
            if (uri.getScheme() == null || uri.getHost() == null) {
                return null;
            }
            String scheme = uri.getScheme().toLowerCase(Locale.ROOT);
            if (!scheme.equals("https") && !scheme.equals("http")) {
                return null;
            }
            String origin = scheme + "://" + uri.getHost().toLowerCase(Locale.ROOT);
            if (uri.getPort() == -1) {
                return origin;
            }
            return origin + ":" + uri.getPort();
        } catch (URISyntaxException e) {
            return null;
        }
    }

    private static void add(List<String> found, String address) {
        String origin = originOf(address);
        if (origin != null) {
            found.add(origin);
        }
    }
}
