package nl.devidian.app;

import java.net.URI;
import java.util.regex.Pattern;

/**
 * Signing in with GitHub has to happen inside the app, as another browser would keep the session
 * for itself. Every other page of someone else opens in the browser.
 */
final class SignInPages {

    private static final String HOST = "github.com";
    // The first page can send them on before it shows, so the page they come from says nothing yet.
    private static final Pattern SIGN_IN = Pattern.compile("/(login|sessions)(/.*)?");

    private SignInPages() {}

    static boolean belongInApp(String current, String next) {
        URI target = parse(next);
        if (target == null || !isGitHub(target)) {
            return false;
        }
        URI from = parse(current);
        return SIGN_IN.matcher(target.getPath()).matches() || (from != null && isGitHub(from));
    }

    private static boolean isGitHub(URI uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost());
    }

    private static URI parse(String url) {
        if (url == null) {
            return null;
        }
        try {
            return URI.create(url);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
