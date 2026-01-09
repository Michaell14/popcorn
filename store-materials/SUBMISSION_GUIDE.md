# App Store & Play Store Submission Guide

## Overview

This folder contains all marketing materials needed for submitting Popcorn to both the Apple App Store and Google Play Store.

---

## File Inventory

### Core Marketing Materials
1. **APP_STORE_DESCRIPTION.md** - Full description for App Store (2,392 chars / 4,000 max)
2. **PLAY_STORE_SHORT_DESCRIPTION.md** - Short tagline for Google Play (79 chars / 80 max)
3. **APP_STORE_KEYWORDS.md** - Search keywords for App Store (99 chars / 100 max)
4. **PROMOTIONAL_TEXT.md** - Featured text at top of listing (135 chars / 170 max)
5. **APP_SUBTITLE.md** - Short subtitle below app name (29 chars / 30 max)
6. **WHATS_NEW_V1.md** - Version 1.0.0 release notes (215 chars)
7. **FEATURE_BULLETS.md** - 7 key feature descriptions for store pages
8. **PRIVACY_POLICY.md** - Complete privacy policy (required for both stores)

---

## Apple App Store Submission Checklist

### Required Information

#### App Information
- **Name**: Popcorn
- **Subtitle**: AI Movies for Every Mood 🍿 (from APP_SUBTITLE.md)
- **Primary Category**: Entertainment
- **Secondary Category**: Social Networking
- **Content Rating**: 4+ (No objectionable content)

#### Promotional Text
Use content from **PROMOTIONAL_TEXT.md**:
```
Stop scrolling, start watching. AI finds the perfect movie for your mood in seconds. From restless to relaxed, bored to inspired. 🍿✨
```

#### Description
Use content from **APP_STORE_DESCRIPTION.md** (copy the entire content)

#### Keywords
Use content from **APP_STORE_KEYWORDS.md**:
```
movies,film,recommendations,AI,mood,streaming,watch,discover,letterboxd,social,netflix,entertainment
```

**Tips for Keywords**:
- No spaces after commas
- No competitor app names (like "letterboxd")
- Focus on terms users actually search for
- Consider alternatives: "watch list", "movie tracker", "film finder", "what to watch"

#### What's New (Version 1.0.0)
Use content from **WHATS_NEW_V1.md**

#### Support & Privacy URLs
- **Privacy Policy URL**: Upload PRIVACY_POLICY.md to your website, then provide the URL
  - Example: `https://yourwebsite.com/privacy`
  - Or use GitHub Pages: Upload to GitHub repo, enable Pages
- **Support URL**: Create a support page or email
  - Example: `https://yourwebsite.com/support`
  - Or: `mailto:support@popcorn.app`

### Screenshots Required

**iPhone (Required)**
- 6.7" Display (iPhone 15 Pro Max, 14 Pro Max, 13 Pro Max, 12 Pro Max): 1290 x 2796 pixels
- 6.5" Display (iPhone 11 Pro Max, XS Max): 1242 x 2688 pixels
- Minimum: 3 screenshots
- Maximum: 10 screenshots

**Recommended Screenshots**:
1. Mood Meter screen (show the core feature)
2. Movie Suggestions screen (show AI recommendations)
3. Movie Detail screen (show rich content)
4. Activity Feed (show social aspect)
5. Profile screen (show tracking features)

**iPad (Optional but recommended)**
- 12.9" Display (iPad Pro): 2048 x 2732 pixels
- Minimum: 3 screenshots

**Design Tips**:
- Add device frames for professional look
- Include short text overlays explaining features
- Use screenshots from actual app, not mockups
- Show real movie data and content
- Highlight unique features (Mood Meter, AI recommendations)

### App Preview Video (Optional)

**Specs**:
- Length: 15-30 seconds
- Format: .mov, .mp4, .m4v
- Resolution: 1080p or 4K
- Aspect Ratio: 16:9 or 9:16 (portrait recommended for mobile)

**Suggested Content**:
1. Show Mood Meter in action (0-5s)
2. Swipe through suggestions (6-10s)
3. Bookmark and track movies (11-15s)
4. View friend activity (16-20s)
5. End with app logo and tagline (21-30s)

### App Icon
- **Size**: 1024 x 1024 pixels
- **Format**: PNG (no transparency)
- **Design**: Should work at small sizes (60x60px on device)

---

## Google Play Store Submission Checklist

### Required Information

#### App Details
- **App Name**: Popcorn
- **Short Description**: Use **PLAY_STORE_SHORT_DESCRIPTION.md**
  ```
  AI movie recommendations based on your mood journey. No more endless scrolling.
  ```

#### Full Description
Use **APP_STORE_DESCRIPTION.md** (Play Store allows up to 4,000 characters, same as App Store)

**Note**: Play Store supports basic HTML formatting:
- Use `<b>bold</b>` for section headers
- Use `<br>` for line breaks
- Consider reformatting for better readability

#### Categorization
- **Category**: Entertainment
- **Tags**: Movies, Social, AI, Recommendations, Streaming
- **Content Rating**: Everyone (complete IARC questionnaire)

### Graphics Assets

**App Icon**
- **Size**: 512 x 512 pixels
- **Format**: PNG (32-bit, with alpha channel)

**Feature Graphic** (Required)
- **Size**: 1024 x 500 pixels
- **Format**: JPEG or 24-bit PNG (no alpha)
- **Content**: App logo, tagline, and visual elements
- **Tip**: This appears at the top of your store listing—make it eye-catching

**Phone Screenshots** (Required)
- **Minimum**: 2 screenshots
- **Maximum**: 8 screenshots
- **Format**: JPEG or 24-bit PNG
- **Minimum Dimension**: 320px
- **Maximum Dimension**: 3840px
- **Aspect Ratio**: 16:9 to 9:16

**Recommended Screenshots** (Same as App Store):
1. Mood Meter screen
2. Movie Suggestions with AI explanation
3. Movie Detail with cast
4. Activity Feed
5. Profile and lists

**7-inch Tablet Screenshots** (Optional)
**10-inch Tablet Screenshots** (Optional)

**Promo Video** (Optional)
- Upload to YouTube
- Provide YouTube URL
- Same content as App Store preview video

### Privacy & Legal

**Privacy Policy**
- Upload **PRIVACY_POLICY.md** to your website
- Provide URL in Play Console
- **Required** before app can be published

**Data Safety Section**
Complete the Data Safety form in Play Console. Based on our app:

**Data Collected**:
- ✅ Personal info (email, username, name)
- ✅ Photos (optional profile photo)
- ✅ App activity (movies watched, ratings, reviews)
- ✅ App info and performance (crash logs, diagnostics)

**Data Sharing**:
- ✅ Shared with Supabase (hosting)
- ✅ Shared with TMDB (movie queries)
- ✅ Shared with Groq AI (mood recommendations)

**Data Security**:
- ✅ Data encrypted in transit
- ✅ Data encrypted at rest
- ✅ Users can request data deletion
- ✅ Committed to follow Play Families Policy

**Data Usage**:
- ✅ App functionality (core service)
- ✅ Personalization (recommendations)
- ❌ Advertising (we don't use ads)
- ❌ Analytics (only basic usage stats)

---

## Before Submitting

### Technical Requirements

**App Store (iOS)**
- [ ] Xcode build uploaded to App Store Connect
- [ ] TestFlight testing completed
- [ ] App Store Connect profile complete
- [ ] Bank/tax information submitted (for paid apps/IAP)
- [ ] All App Store guidelines reviewed
- [ ] Privacy Policy hosted and accessible

**Play Store (Android)**
- [ ] APK or App Bundle (.aab) generated
- [ ] Internal testing track tested
- [ ] Play Console developer account created ($25 one-time fee)
- [ ] All Play Store policies reviewed
- [ ] Privacy Policy hosted and accessible
- [ ] Data Safety form completed

### Content Review Checklist

Both stores will review your app for:
- [ ] **No inappropriate content** (we're good—movie app)
- [ ] **No misleading claims** (ensure AI recommendations work as described)
- [ ] **Accurate screenshots** (must match actual app functionality)
- [ ] **Working links** (privacy policy, support URL)
- [ ] **Third-party compliance** (TMDB API terms, Groq AI terms)
- [ ] **User-generated content moderation** (friend reviews—add reporting feature)

### Pre-Launch Testing

- [ ] Test on multiple devices (iPhone, Android phones, tablets)
- [ ] Verify AI recommendations work consistently
- [ ] Test offline behavior (error messages)
- [ ] Ensure all third-party API keys are production keys (not dev/test)
- [ ] Test account creation, login, logout
- [ ] Verify privacy policy matches actual data practices
- [ ] Test social features (friend requests, activity feed)
- [ ] Check all links in app (privacy policy, support)

---

## Submission Timeline

### Apple App Store
- **Review Time**: 1-3 days (typically 24-48 hours)
- **Rejection Rate**: ~40% of first-time submissions
- **Common Reasons**: Crashes, misleading screenshots, privacy issues

**Tips**:
- Submit Monday-Wednesday for faster review
- Avoid holiday weeks
- Respond to rejections quickly with detailed explanations
- Use TestFlight to catch bugs before submission

### Google Play Store
- **Review Time**: 1-3 days for first submission
- **Subsequent Updates**: Often within hours
- **Rejection Rate**: Lower than App Store (~20%)

**Tips**:
- Internal testing track reviewed faster
- Staged rollouts (10% → 50% → 100%) recommended for v1.0
- Respond to pre-launch reports (automated testing)

---

## Marketing Strategy

### Pre-Launch
- Create landing page (use APP_STORE_DESCRIPTION.md content)
- Set up social media accounts (@popcorn_app)
- Build email waitlist
- Create demo video for social media
- Reach out to movie/tech bloggers

### Launch Day
- Post on Product Hunt, Hacker News, Reddit (r/movies, r/apps)
- Send email to waitlist with download links
- Share on social media with hashtags: #Popcorn #MovieRecommendations #AIMovies
- Submit to app review sites (AppAdvice, TechCrunch, The Verge)

### Post-Launch
- Monitor reviews and ratings
- Respond to user feedback
- Update "What's New" for each version
- Run App Store Search Ads (test keywords)
- Collect user testimonials for marketing

---

## Updating Store Listings

### When to Update

**Keywords**: Every 3-6 months based on search performance
**Screenshots**: When major UI changes occur
**Description**: When new features launch
**What's New**: Every app update (even minor bug fixes)

### Version Update Template

For future versions, use this template for "What's New":

```
What's New in [Version X.X.X]:

[Emoji] [Feature 1]
[Emoji] [Feature 2]
[Emoji] [Feature 3]

Bug fixes and performance improvements.

Love Popcorn? Leave us a review!
```

---

## Localization (Future)

If expanding internationally:

**Priority Markets**:
1. English (US, UK, Canada, Australia)
2. Spanish (Spain, Latin America)
3. French (France, Canada)
4. German
5. Japanese

**What to Localize**:
- App name (consider keeping "Popcorn" in all languages)
- Description and keywords
- Screenshots (text overlays)
- Privacy policy
- In-app content (mood names, UI text)

---

## Analytics & Monitoring

### Track These Metrics

**App Store Connect / Play Console**:
- Downloads per day
- Conversion rate (impressions → downloads)
- Keyword rankings
- Ratings and reviews
- Crashes and errors

**In-App Analytics**:
- User sign-ups
- Mood Meter usage
- Movies bookmarked/watched
- Friend connections
- Retention (Day 1, Day 7, Day 30)

**User Feedback**:
- Monitor reviews daily
- Respond to negative reviews professionally
- Thank users for positive reviews
- Use feedback to prioritize features

---

## Support Resources

### Apple
- [App Store Connect Help](https://developer.apple.com/help/app-store-connect/)
- [App Store Review Guidelines](https://developer.apple.com/app-store/review/guidelines/)
- [Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/)

### Google
- [Play Console Help](https://support.google.com/googleplay/android-developer/)
- [Play Store Developer Policies](https://play.google.com/about/developer-content-policy/)
- [Material Design Guidelines](https://m3.material.io/)

### Design Tools
- [Screenshots.pro](https://screenshots.pro/) - Device frame mockups
- [App Store Screenshot Generator](https://www.appstorescreenshot.com/)
- [App Preview Studio](https://apppreview.studio/) - Video creation

---

## Contact & Questions

**If you need help**:
1. Review this guide carefully
2. Check App Store/Play Store documentation
3. Search developer forums (Stack Overflow, Reddit r/iOSProgramming, r/androiddev)
4. Join app developer communities on Discord/Slack

**Before reaching out**:
- Have your app reviewed by friends/beta testers
- Take screenshots on actual devices (not simulator)
- Test all features thoroughly
- Read rejection reasons carefully (Apple/Google provide detailed feedback)

---

## Final Checklist

- [ ] All marketing materials reviewed and finalized
- [ ] Privacy policy hosted online
- [ ] Support email/page created
- [ ] App tested on real devices
- [ ] Screenshots taken and designed
- [ ] (Optional) Promo video created
- [ ] App Store Connect / Play Console account ready
- [ ] Bank/tax info submitted (if applicable)
- [ ] App submitted for review
- [ ] Launch plan ready

---

**Good luck with your launch! 🍿🚀**

Questions? Create an issue in this repo or reach out to the development team.
