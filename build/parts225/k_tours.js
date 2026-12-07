
  /* ---------- the academy's page tours (wave122's engine; trainings row tour:contentstudio; tour:studio is the Email studio (wave202)) ---------- */
  function addTours() {
    try {
      var T = window.w122; if (!T || !T.tours) return false;
      var OPT = { opt: 1 };
      var St = function (sel, t, p, o) { var x = { s: sel, t: t, p: p }; if (o) Object.keys(o).forEach(function (k) { x[k] = o[k]; }); return x; };
      var Ct = function (t, p) { return { c: 1, t: t, p: p }; };
      if (!T.tours.contentstudio || !T.tours.contentstudio.__w225) T.tours.contentstudio = { __w225: true, tab: 'studio', icon: 'grid', hash: '#studio', steps: [
        St('#studio > .w118mast', 'Content Studio', 'Everything for our social media in one app: plan, approve, post, answer comments and see what worked, on Instagram, Facebook, Threads, LinkedIn, TikTok and YouTube.'),
        St('#w225host .kpis', 'At a glance', 'What is scheduled, what waits for approval, comments to answer, the weekly goal and the clicks on our links. Each number opens its page.', OPT),
        St('#w225host .grid2', 'The week ahead', 'The next seven days, anything that needs attention, the goals and how each platform posts.', OPT),
        Ct('The app menu', 'Calendar to plan and write posts; Queue and schedule for the posting times and goals; Approvals; Comments; Messages for the direct messages on Facebook and Instagram; Hashtags for public Instagram posts under our campaign hashtags; Keyword replies for the message people get when they comment a keyword; Library for templates, hashtags and saved replies; Link pages for our link in bio and campaign pages, with who clicks what; Short links; Analytics; Paid and organic for what our ads did beside our posts; Report; Connections.'),
        Ct('Messages', 'Direct messages to our Facebook Page and Instagram arrive here. The marketing team answers them within 24 hours of the person’s last message (Meta’s rule); after that, answer in Meta Business Suite. Marketing leads and admins can take a conversation out of the inbox.'),
        Ct('Keyword replies', 'In Inbox, Keyword replies: a flow is a keyword, the post it listens on and the direct message people get when they comment it on Instagram, for example the link to a sign-up. The marketing team writes flows; a marketing lead or an admin turns a flow on, and turns Sending to Test or Live. Nothing goes out while Sending is Off. Try a comment shows which flow would answer, without sending anything.'),
        Ct('Approvals', 'Marketing leads and admins publish. Everyone else presses Send for approval in the composer; a lead approves it or sends it back with a note, and you hear about it in the Hub and on Slack.'),
        Ct('Reminders', 'Where the Hub cannot post yet (LinkedIn, TikTok or YouTube until they are connected), the post’s owner gets a reminder at post time with the caption and the media. Post it in the app, then press Mark posted.')
      ] };
      var cc = T.tours.contentcal;
      if (cc && !cc.__w225) {
        cc.__w225 = true;
        cc.steps = (cc.steps || []).map(function (s) {
          if (s.s === '#contentcal .w116top') return St(s.s, 'Content calendar', 'Plan, approve and publish posts for Instagram, Facebook, Threads, LinkedIn, TikTok and YouTube. It lives in the Content Studio app.');
          if (s.s === '#contentcal .cap') return St(s.s, 'How we post', 'Which platforms the Hub posts to directly, and which ones send a reminder to post by hand. Connections in the Content Studio sets them up.', OPT);
          if (s.c && s.t === 'The composer') return Ct('The composer', 'Pick the platforms, write the caption (the Hub drafts it and tailors it for each platform), add images or a video with alt text, a first comment and tags. Preview it on each platform, then plan it, schedule it in the next free slot, or send it for approval.');
          if (s.s === '#contentcal .chips') return St(s.s, 'Filters', 'By platform, state, tag, and the posts waiting for approval.', OPT);
          return s;
        });
      }
      return true;
    } catch (e) { return false; }
  }
