package com.rfp.backend.service;

import com.rfp.backend.util.TextUtil;
import jakarta.mail.*;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.search.AndTerm;
import jakarta.mail.search.FlagTerm;
import jakarta.mail.search.SubjectTerm;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Properties;
import jakarta.mail.search.SearchTerm;

@Service
public class ImapService {

  @Value("${app.imap.host}") private String host;
  @Value("${app.imap.port}") private int port;
  @Value("${app.imap.user}") private String user;
  @Value("${app.imap.pass}") private String pass;
  @Value("${app.imap.tlsInsecure}") private boolean tlsInsecure;

  public record ParsedEmail(String from, String subject, String text) {}

  public List<ParsedEmail> fetchUnreadRepliesForRfp(int rfpNumber) throws Exception {
    Properties props = new Properties();
    props.put("mail.store.protocol", "imaps");
    props.put("mail.imaps.host", host);
    props.put("mail.imaps.port", String.valueOf(port));

    if (tlsInsecure) {
      // WARNING: dev/demo only. Fix properly in prod by trusting correct CA.
      props.put("mail.imaps.ssl.trust", "*");
    } else {
      props.put("mail.imaps.ssl.trust", host);
    }

    Session session = Session.getInstance(props);
    Store store = session.getStore("imaps");
    store.connect(host, port, user, pass);

    Folder inbox = store.getFolder("INBOX");
    inbox.open(Folder.READ_WRITE);

    // UNSEEN + subject contains "RFP {n}:"
    FlagTerm unseen = new FlagTerm(new Flags(Flags.Flag.SEEN), false);
    SubjectTerm subjectTerm = new SubjectTerm("RFP " + rfpNumber + ":");
    SearchTerm term = new AndTerm(unseen, subjectTerm);

    Message[] messages = inbox.search(term);
    List<ParsedEmail> out = new ArrayList<>();

    for (Message msg : messages) {
      String from = extractFrom(msg);
      String subject = msg.getSubject() == null ? "" : msg.getSubject();
      String body = extractText(msg);

      // Mark as seen
      msg.setFlag(Flags.Flag.SEEN, true);

      out.add(new ParsedEmail(from, subject, body));
    }

    inbox.close();
    store.close();
    return out;
  }

  private String extractFrom(Message msg) throws Exception {
    Address[] froms = msg.getFrom();
    if (froms == null || froms.length == 0) return "";
    if (froms[0] instanceof InternetAddress ia) {
      return ia.getAddress() == null ? "" : ia.getAddress().toLowerCase();
    }
    return froms[0].toString().toLowerCase();
  }

  private String extractText(Part p) throws Exception {
    if (p.isMimeType("text/plain")) {
      Object c = p.getContent();
      return c == null ? "" : c.toString();
    }
    if (p.isMimeType("text/html")) {
      Object c = p.getContent();
      return TextUtil.stripHtml(c == null ? "" : c.toString());
    }
    if (p.isMimeType("multipart/*")) {
      Multipart mp = (Multipart) p.getContent();
      String text = "";
      String html = "";
      for (int i = 0; i < mp.getCount(); i++) {
        BodyPart bp = mp.getBodyPart(i);
        if (bp.isMimeType("text/plain") && text.isBlank()) {
          text = extractText(bp);
        } else if (bp.isMimeType("text/html") && html.isBlank()) {
          html = extractText(bp);
        }
      }
      return !text.isBlank() ? text : html;
    }
    return "";
  }
}
