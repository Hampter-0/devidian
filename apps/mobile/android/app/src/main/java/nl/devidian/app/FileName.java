package nl.devidian.app;

import android.net.Uri;
import android.webkit.URLUtil;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

final class FileName {

    private static final Pattern ENCODED = Pattern.compile("filename\\*=UTF-8''([^;]+)", Pattern.CASE_INSENSITIVE);

    private FileName() {}

    static String of(String url, String disposition, String type) {
        Matcher encoded = ENCODED.matcher(String.valueOf(disposition));
        if (encoded.find()) {
            return Uri.decode(encoded.group(1)).replaceAll("[\\\\/:*?\"<>|\\p{Cntrl}]", "_");
        }
        return URLUtil.guessFileName(url, disposition, type);
    }
}
