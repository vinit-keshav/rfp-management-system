package com.rfp.backend.util;

public class TextUtil {
  public static String stripHtml(String html) {
    if (html == null) return "";
    return html
        .replaceAll("(?is)<script.*?>.*?</script>", "")
        .replaceAll("(?is)<style.*?>.*?</style>", "")
        .replaceAll("(?i)<br\\s*/?>", "\n")
        .replaceAll("(?i)</p>", "\n")
        .replaceAll("(?s)<.*?>", "")
        .replace("&nbsp;", " ")
        .replace("&amp;", "&")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .trim();
  }

  public static String onlyDigitsDot(String s) {
    if (s == null) return "";
    return s.replaceAll("[^0-9.]", "");
  }
}
