"use client"

const modules = [
  {
    id: 1,
    title: "Snapchat Ads Manager Setup",
    content: `
# Snapchat Ads Manager Setup

## Understanding Snapchat's Unique Platform

### Why Snapchat Advertising?
Snapchat is the go-to platform for reaching Gen Z and younger millennials with authentic, engaging content.

**Key Platform Benefits:**
- **Young Audience**: 75% of users are under 34 years old
- **High Engagement**: Users open the app 30+ times per day
- **AR Innovation**: Leading platform for augmented reality experiences
- **Authentic Content**: Focus on real, unfiltered moments
- **Mobile-First**: Designed specifically for mobile consumption

**Snapchat User Behavior:**
- Average session time: 30+ minutes
- Daily active users: 375+ million globally
- High purchasing power among young demographics
- Strong influence on purchase decisions
- Preference for video and visual content

## Setting Up Your Snapchat Ads Account

### Account Creation Process

**Step 1: Business Account Setup**
**DO:**
- Use a business email address
- Choose a clear, recognizable business name
- Select the correct business category
- Provide accurate business information
- Verify your business details

**DON'T:**
- Use personal email for business advertising
- Choose confusing or generic business names
- Skip the verification process
- Provide inaccurate business information
- Ignore Snapchat's business policies

**Step 2: Payment Method Setup**
- Add valid credit card or payment method
- Set up billing information accurately
- Choose appropriate currency settings
- Set up billing alerts and notifications
- Understand Snapchat's billing cycles

### Snapchat Ads Manager Interface

**Main Navigation Sections:**
1. **Dashboard**: Overview of account performance
2. **Campaigns**: Campaign creation and management
3. **Assets**: Creative assets and audience management
4. **Reports**: Performance analytics and insights
5. **Settings**: Account and billing settings

**Dashboard Overview:**
- **Performance Summary**: Key metrics at a glance
- **Recent Activity**: Latest campaign updates
- **Recommendations**: Snapchat's optimization suggestions
- **Account Health**: Overall account status

## Account Structure and Organization

### Campaign Hierarchy

**Snapchat Ads Structure:**
1. **Ad Account Level**: Overall account settings
2. **Campaign Level**: Objective and budget settings
3. **Ad Set Level**: Targeting and placement options
4. **Ad Level**: Creative assets and copy

**Organization Best Practices:**
**DO:**
- Use clear, descriptive naming conventions
- Organize campaigns by objective or product
- Create separate campaigns for different audiences
- Maintain consistent naming structure
- Document campaign purposes and goals

**DON'T:**
- Use confusing or generic names
- Mix different objectives in one campaign
- Create overly complex structures
- Ignore naming conventions
- Skip campaign documentation

### Naming Convention Examples

**Campaign Names:**
- "Brand_Awareness_Q1_2024"
- "App_Install_iOS_Holiday"
- "Traffic_Blog_Content_March"
- "Conversions_Ecommerce_Summer"

**Ad Set Names:**
- "18-24_Female_Fashion_Interest"
- "Lookalike_Customers_Broad"
- "Retargeting_Website_Visitors"
- "Custom_Audience_Email_List"

## Snapchat Pixel Implementation

### Pixel Setup and Installation

**What is Snapchat Pixel?**
The Snapchat Pixel is a piece of code that tracks user actions on your website, enabling:
- Conversion tracking and optimization
- Audience creation for retargeting
- Attribution and performance measurement
- Custom audience building

**Pixel Installation Steps:**
1. **Generate Pixel Code**: Create in Ads Manager
2. **Install Base Code**: Add to all website pages
3. **Set Up Events**: Track specific user actions
4. **Verify Installation**: Use Snapchat Pixel Helper
5. **Test Tracking**: Confirm events are firing correctly

**Standard Events to Track:**
- **PAGE_VIEW**: General website visits
- **VIEW_CONTENT**: Product or content views
- **ADD_CART**: Shopping cart additions
- **PURCHASE**: Completed transactions
- **SIGN_UP**: Account registrations
- **SUBSCRIBE**: Newsletter subscriptions

### Pixel Verification and Testing

**Verification Methods:**
1. **Snapchat Pixel Helper**: Browser extension for testing
2. **Events Manager**: Real-time event monitoring
3. **Test Events**: Manual event testing
4. **Debug Mode**: Detailed event information

**Common Pixel Issues:**
**DON'T:**
- Install pixel on only some pages
- Forget to test pixel implementation
- Ignore pixel firing errors
- Skip event parameter setup
- Neglect to update pixel for site changes

## Business Verification and Compliance

### Business Verification Process

**Verification Requirements:**
- Valid business registration documents
- Consistent business information across platforms
- Active business website with clear policies
- Compliance with Snapchat's advertising policies

**Verification Benefits:**
- Access to advanced advertising features
- Higher spending limits
- Priority customer support
- Enhanced account security
- Improved ad delivery

### Advertising Policy Compliance

**Key Policy Areas:**
1. **Prohibited Content**: What you cannot advertise
2. **Restricted Content**: Content requiring special approval
3. **Community Guidelines**: Platform behavior standards
4. **Technical Requirements**: Ad format specifications
5. **Landing Page Policies**: Website quality standards

**Common Policy Violations:**
**DON'T:**
- Advertise prohibited products or services
- Use misleading or false claims
- Violate intellectual property rights
- Create inappropriate or offensive content
- Ignore age-appropriate content guidelines

## Account Security and Management

### Security Best Practices

**Account Security Measures:**
**DO:**
- Enable two-factor authentication
- Use strong, unique passwords
- Limit account access to necessary personnel
- Regularly review account permissions
- Monitor account activity for suspicious behavior

**DON'T:**
- Share account credentials
- Use weak or common passwords
- Ignore security notifications
- Grant unnecessary account access
- Skip regular security audits

### Team Management and Permissions

**User Roles and Permissions:**
1. **Admin**: Full account access and management
2. **Advertiser**: Campaign creation and management
3. **Analyst**: Reporting and analytics access
4. **Creative**: Asset management and creation

**Permission Management:**
- Grant minimum necessary permissions
- Regularly review and update access
- Remove access for former team members
- Document permission changes
- Train team members on platform use

## Initial Account Optimization

### Account Settings Configuration

**Essential Settings:**
1. **Time Zone**: Match your business location
2. **Currency**: Choose appropriate currency
3. **Attribution Window**: Set conversion tracking window
4. **Notifications**: Configure important alerts
5. **Billing**: Set up payment methods and limits

**Optimization Recommendations:**
- Complete all account setup steps
- Upload business logo and information
- Set up conversion tracking immediately
- Create initial audience segments
- Plan campaign structure before launching

### Preparation for First Campaign

**Pre-Launch Checklist:**
- [ ] Account fully set up and verified
- [ ] Pixel installed and tested
- [ ] Business information complete
- [ ] Payment method added
- [ ] Team permissions configured
- [ ] Initial audiences created
- [ ] Creative assets prepared
- [ ] Campaign objectives defined

## Common Setup Mistakes to Avoid

**DON'T:**
- Rush through account setup process
- Skip pixel implementation
- Ignore business verification
- Use personal account for business advertising
- Forget to set up conversion tracking
- Neglect team permission management
- Skip policy compliance review
- Ignore account security measures

## Pro Tips for Account Success

1. **Complete Setup First**: Finish all setup before launching campaigns
2. **Plan Structure**: Design campaign organization before creating
3. **Test Everything**: Verify all tracking and setup elements
4. **Stay Compliant**: Regularly review and follow platform policies
5. **Secure Account**: Implement strong security measures
6. **Document Process**: Keep records of setup and changes
7. **Team Training**: Ensure team understands platform basics
8. **Regular Audits**: Periodically review account health and settings
    `,
    survey: {
      questions: [
        {
          question: "What percentage of Snapchat users are under 34 years old?",
          options: ["50%", "65%", "75%", "85%"],
          correct: 2
        },
        {
          question: "What is the Snapchat Pixel used for?",
          options: ["Creating ads", "Tracking website actions", "Managing campaigns", "Uploading content"],
          correct: 1
        },
        {
          question: "What are the four levels of Snapchat's campaign structure?",
          options: [
            "Account, Campaign, Ad Set, Ad", 
            "Campaign, Ad Group, Keywords, Ads", 
            "Account, Campaign, Targeting, Creative", 
            "Business, Campaign, Audience, Content"
          ],
          correct: 0
        }
      ]
    }
  },
  {
    id: 2,
    title: "AR Lens & Video Ads",
    content: `
# AR Lens & Video Ads

## Understanding Snapchat's AR Ecosystem

### The Power of Augmented Reality

**Why AR Matters on Snapchat:**
- **Native Experience**: AR is core to Snapchat's platform
- **High Engagement**: AR Lenses have 6x higher engagement than standard ads
- **Viral Potential**: Users share AR experiences with friends
- **Brand Immersion**: Create memorable brand interactions
- **Innovation Leadership**: Snapchat leads in consumer AR adoption

**AR Usage Statistics:**
- Over 200 million users engage with AR daily
- Average AR session lasts 75+ seconds
- 75% of users share AR experiences
- AR drives 3x higher brand recall
- 19% increase in purchase intent with AR ads

### Types of AR Advertising

**AR Ad Formats:**
1. **Lens Ads**: Sponsored AR experiences in Lens carousel
2. **AR Commercials**: Video ads that unlock AR experiences
3. **Lens Web**: AR experiences accessible via web browsers
4. **World Lenses**: AR that transforms the environment
5. **Face Lenses**: AR that enhances or transforms faces

## Creating Effective AR Lens Campaigns

### AR Lens Strategy Development

**Lens Concept Development:**
**DO:**
- Align AR experience with brand identity
- Create interactive and engaging experiences
- Consider user sharing behavior
- Design for mobile-first interaction
- Include clear brand integration

**DON'T:**
- Create overly complex AR experiences
- Ignore brand consistency in AR design
- Make AR experiences too promotional
- Forget to optimize for different devices
- Neglect user experience testing

**Successful AR Lens Types:**
1. **Try-On Experiences**: Virtual product trials
2. **Face Filters**: Fun and shareable transformations
3. **World Effects**: Environmental AR experiences
4. **Games and Interactions**: Playable AR content
5. **Educational Lenses**: Informative AR experiences

### AR Lens Creation Process

**Development Options:**
1. **Lens Studio**: Snapchat's free AR creation tool
2. **Third-Party Developers**: Professional AR agencies
3. **Template-Based**: Pre-built AR templates
4. **Custom Development**: Fully custom AR experiences

**Lens Studio Basics:**
- **Free Tool**: Available for download
- **Templates**: Pre-built AR effects to customize
- **Scripting**: Advanced customization options
- **Testing**: Real-time preview and testing
- **Publishing**: Direct submission to Snapchat

**AR Development Best Practices:**
**DO:**
- Start with simple concepts and iterate
- Test on multiple devices and lighting conditions
- Optimize for performance and battery usage
- Include clear instructions for users
- Design for vertical mobile orientation

**DON'T:**
- Create resource-intensive AR experiences
- Ignore accessibility considerations
- Skip testing on various devices
- Make AR interactions too complicated
- Forget to include brand elements

## Video Advertising on Snapchat

### Video Ad Formats

**Snapchat Video Ad Types:**
1. **Snap Ads**: Full-screen vertical video ads
2. **Story Ads**: Ads within Discover content
3. **Collection Ads**: Product catalog showcases
4. **Dynamic Ads**: Personalized product ads
5. **Commercials**: Longer-form video content

**Video Specifications:**
- **Aspect Ratio**: 9:16 (vertical) preferred
- **Duration**: 3-180 seconds (6 seconds recommended)
- **File Size**: Maximum 1GB
- **Resolution**: 1080x1920 pixels minimum
- **Frame Rate**: 30fps recommended

### Video Content Strategy

**Effective Video Content Elements:**
**DO:**
- Hook viewers in the first 3 seconds
- Create content that feels native to Snapchat
- Use vertical video format
- Include captions for sound-off viewing
- End with clear call-to-action

**DON'T:**
- Repurpose horizontal video content
- Create overly polished, TV-style ads
- Ignore the importance of the first few seconds
- Forget to optimize for mobile viewing
- Use small text that's hard to read

**Video Content Types:**
1. **Behind-the-Scenes**: Authentic brand moments
2. **Product Demonstrations**: Show products in action
3. **User-Generated Content**: Customer testimonials
4. **Tutorials**: Educational how-to content
5. **Entertainment**: Fun, engaging content

### Video Production Best Practices

**Pre-Production Planning:**
- Define clear video objectives
- Understand your target audience
- Plan for vertical format from start
- Create detailed storyboards
- Consider Snapchat's creative best practices

**Production Guidelines:**
**Technical Requirements:**
- Shoot in vertical orientation (9:16)
- Use high-quality cameras and audio
- Ensure good lighting conditions
- Plan for mobile viewing experience
- Consider file size limitations

**Creative Guidelines:**
- Start with attention-grabbing visuals
- Keep messaging clear and concise
- Use bold, readable text overlays
- Include brand elements naturally
- End with compelling call-to-action

**Post-Production Optimization:**
- Edit specifically for mobile viewing
- Add captions for accessibility
- Optimize file size for fast loading
- Test on various devices
- Include proper metadata and tags

## Advanced AR and Video Strategies

### AR Lens Optimization

**Performance Optimization:**
- **Loading Speed**: Minimize initial load time
- **Tracking Stability**: Ensure consistent AR tracking
- **Battery Efficiency**: Optimize for device performance
- **User Experience**: Smooth and intuitive interactions
- **Sharing Features**: Easy sharing mechanisms

**Engagement Optimization:**
**DO:**
- Create shareable moments within the experience
- Include interactive elements and surprises
- Design for repeat usage
- Incorporate trending themes and topics
- Enable easy social sharing

**DON'T:**
- Create one-time-use experiences
- Ignore user feedback and behavior
- Make AR experiences too complex
- Forget to update for seasonal relevance
- Neglect performance monitoring

### Video Ad Optimization

**Creative Testing:**
- Test different opening hooks
- Experiment with video lengths
- Try various call-to-action approaches
- Test different music and sound effects
- Compare animated vs. live-action content

**Performance Metrics:**
- **View Rate**: Percentage of impressions that became views
- **Video View Time**: Average viewing duration
- **Completion Rate**: Percentage who watched to end
- **Swipe-Up Rate**: Engagement with call-to-action
- **Share Rate**: Social sharing of video content

## Measuring AR and Video Performance

### AR Lens Analytics

**Key AR Metrics:**
- **Lens Views**: Total number of lens activations
- **Lens Plays**: Number of times lens was used
- **Lens Shares**: Social sharing of AR experiences
- **Lens Time**: Average time spent with lens
- **Unique Users**: Individual users who tried lens

**AR Performance Optimization:**
- Monitor lens usage patterns
- Analyze sharing behavior
- Track user engagement duration
- Identify popular lens features
- Optimize based on user feedback

### Video Performance Analysis

**Video Analytics:**
- **Impressions**: Number of times video was shown
- **Views**: Number of video plays
- **View Rate**: Views divided by impressions
- **Completion Rate**: Percentage who watched completely
- **Engagement Rate**: Interactions per view

**Optimization Strategies:**
- Analyze drop-off points in videos
- Test different video lengths
- Optimize opening seconds for retention
- Improve call-to-action effectiveness
- Enhance video quality and production

## Creative Asset Management

### Asset Organization

**File Management Best Practices:**
**DO:**
- Use consistent naming conventions
- Organize assets by campaign and format
- Maintain version control
- Back up all creative assets
- Document asset specifications

**DON'T:**
- Use confusing file names
- Mix different campaign assets
- Forget to save original files
- Ignore file size requirements
- Skip asset quality checks

### Creative Asset Library

**Asset Categories:**
1. **Video Assets**: Raw footage, edited videos, animations
2. **AR Assets**: 3D models, textures, scripts
3. **Image Assets**: Photos, graphics, logos
4. **Audio Assets**: Music, sound effects, voiceovers
5. **Brand Assets**: Logos, fonts, color palettes

**Quality Control:**
- Review all assets before upload
- Test assets on different devices
- Verify brand compliance
- Check technical specifications
- Ensure accessibility standards

## Advanced Creative Techniques

### AR Innovation Strategies

**Emerging AR Trends:**
1. **Hand Tracking**: Gesture-based interactions
2. **Object Recognition**: Real-world object integration
3. **Location-Based AR**: GPS-triggered experiences
4. **Multi-User AR**: Shared AR experiences
5. **AI-Powered AR**: Machine learning integration

**Creative Innovation:**
- Experiment with new AR capabilities
- Combine AR with other technologies
- Create unique brand experiences
- Push creative boundaries
- Stay ahead of AR trends

### Video Innovation

**Advanced Video Techniques:**
1. **Interactive Videos**: Clickable elements within video
2. **360-Degree Videos**: Immersive video experiences
3. **Stop-Motion Animation**: Creative animation techniques
4. **Time-Lapse Content**: Compressed time storytelling
5. **Split-Screen Narratives**: Multiple story perspectives

## Pro Tips for AR and Video Success

1. **Mobile-First Mindset**: Always design for mobile experience
2. **Test Early and Often**: Continuously test creative assets
3. **Stay Platform Native**: Create content that feels natural on Snapchat
4. **Embrace Authenticity**: Avoid overly polished, traditional advertising
5. **Monitor Performance**: Regularly analyze and optimize creative performance
6. **Stay Current**: Keep up with AR and video trends
7. **User Experience Focus**: Prioritize user enjoyment and engagement
8. **Brand Integration**: Naturally incorporate brand elements
9. **Shareability**: Create content users want to share
10. **Continuous Innovation**: Experiment with new creative approaches
    `,
    survey: {
      questions: [
        {
          question: "How much higher engagement do AR Lenses have compared to standard ads?",
          options: ["2x higher", "4x higher", "6x higher", "8x higher"],
          correct: 2
        },
        {
          question: "What is the recommended duration for Snapchat video ads?",
          options: ["3 seconds", "6 seconds", "15 seconds", "30 seconds"],
          correct: 1
        },
        {
          question: "What aspect ratio is preferred for Snapchat video ads?",
          options: ["16:9 (horizontal)", "1:1 (square)", "9:16 (vertical)", "4:3 (standard)"],
          correct: 2
        }
      ]
    }
  },
  {
    id: 3,
    title: "Audience Targeting",
    content: `
# Audience Targeting

## Understanding Snapchat's Audience

### Snapchat Demographics and Behavior

**Core User Demographics:**
- **Age**: 75% of users are 13-34 years old
- **Gender**: 51% female, 49% male
- **Income**: Higher disposable income among young adults
- **Education**: College-educated and tech-savvy
- **Location**: Strong presence in urban and suburban areas

**User Behavior Patterns:**
- **Daily Usage**: 30+ app opens per day
- **Session Duration**: Average 30+ minutes per session
- **Content Consumption**: Prefers authentic, unfiltered content
- **Shopping Behavior**: High influence on purchase decisions
- **Social Sharing**: Actively shares content with friends

**Platform Unique Characteristics:**
- **Ephemeral Content**: Temporary nature creates urgency
- **Camera-First**: Visual and video content preference
- **Friend-Focused**: Close social connections matter
- **Discovery Mindset**: Open to discovering new brands
- **Mobile Native**: Exclusively mobile platform usage

## Snapchat Targeting Options

### Demographic Targeting

**Age Targeting:**
- **13-17**: Requires special compliance considerations
- **18-24**: Core Gen Z demographic
- **25-34**: Millennial audience with purchasing power
- **35-44**: Growing older millennial segment
- **45+**: Smaller but engaged audience

**Gender Targeting:**
- **All Genders**: Broadest reach
- **Female**: Slightly higher platform usage
- **Male**: Growing engagement and usage
- **Custom**: Specific gender identity targeting

**Location Targeting:**
**DO:**
- Use specific geographic targeting for local businesses
- Consider time zone differences for global campaigns
- Target based on user location, not IP address
- Use radius targeting for location-based businesses
- Exclude irrelevant geographic areas

**DON'T:**
- Target too broadly for local businesses
- Ignore geographic performance differences
- Forget to adjust for seasonal location changes
- Use location targeting without clear business rationale
- Overlook international expansion opportunities

### Interest and Behavior Targeting

**Interest Categories:**
1. **Lifestyle Interests**: Fashion, beauty, fitness, food
2. **Entertainment**: Music, movies, TV, gaming
3. **Technology**: Gadgets, apps, software
4. **Sports**: Various sports and teams
5. **Shopping**: Retail categories and brands

**Behavioral Targeting:**
- **Purchase Behavior**: Recent shopping activity
- **App Usage**: Mobile app engagement patterns
- **Content Engagement**: Types of content consumed
- **Device Usage**: iOS vs Android preferences
- **Travel Behavior**: Location and travel patterns

**Advanced Interest Targeting:**
**DO:**
- Layer multiple interests for precision
- Test broad vs. narrow interest targeting
- Use interest exclusions to refine audiences
- Monitor interest performance regularly
- Combine interests with demographic targeting

**DON'T:**
- Use too many interest layers initially
- Ignore interest performance data
- Assume interests remain static
- Forget to test interest combinations
- Overlook seasonal interest changes

## Custom Audience Creation

### Website-Based Audiences

**Pixel-Based Audiences:**
1. **All Website Visitors**: Broad retargeting audience
2. **Page-Specific Visitors**: Targeted based on specific pages
3. **Time-Based Segments**: Recent vs. older visitors
4. **Behavior-Based**: Actions taken on website
5. **Conversion Audiences**: Users who completed specific actions

**Website Audience Setup:**
**DO:**
- Install Snapchat Pixel on all relevant pages
- Create audiences based on user behavior
- Set appropriate audience duration (1-180 days)
- Use specific page visits for precise targeting
- Exclude recent converters from acquisition campaigns

**DON'T:**
- Create audiences without sufficient data
- Use overly broad website visitor audiences
- Ignore audience size recommendations
- Forget to refresh audience definitions
- Skip testing different audience durations

### Customer List Audiences

**Customer Data Upload:**
- **Email Addresses**: Primary customer identifier
- **Phone Numbers**: Additional matching option
- **Mobile Advertiser IDs**: Device-specific targeting
- **Snapchat User IDs**: Direct platform matching

**List Audience Best Practices:**
**DO:**
- Use high-quality, recent customer data
- Hash sensitive customer information
- Segment lists by customer value or behavior
- Create lookalike audiences from best customers
- Regularly update customer lists

**DON'T:**
- Upload outdated or inaccurate customer data
- Ignore data privacy and compliance requirements
- Use customer lists without proper consent
- Forget to segment customer data appropriately
- Skip list quality verification

### Engagement-Based Audiences

**Snapchat Engagement Audiences:**
1. **Video Viewers**: Users who watched your videos
2. **Website Visitors**: Pixel-tracked website traffic
3. **App Users**: Mobile app engagement
4. **Lead Form Submissions**: Users who submitted forms
5. **Custom Combinations**: Multiple engagement criteria

**Engagement Audience Strategy:**
- Create audiences based on engagement depth
- Use engagement recency for timing
- Combine multiple engagement signals
- Exclude low-quality engagements
- Test different engagement thresholds

## Lookalike Audience Development

### Creating Effective Lookalikes

**Source Audience Selection:**
**Best Source
