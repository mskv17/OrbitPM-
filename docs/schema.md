### MongoDb Document/Model Schema

** user schema **

```javascript
{
    _id:ObjectId() // auto-generated
    name : string // unique , required, trim & 2-50 characters
    email : string // unique , required , trim & lowercase
    password : string // required & unselected in user search query by default (can be selected)
    avathar : string // optional, default: ""
    role : string // enum: ["user", "admin"], default: "user"
    totalOrganizations : number // default: 0
    totalMemberShips : number // default: 0
    isVerified : boolean // default: false
    isDeleted : boolean // default: false
    isBlocked : boolean // default: false
    lastLoging : Date // default: null
    refreshToken : string // optional & unselected in user search query by default (can be selected)
    resetToken : string // optional & unselected in user search query by default (can be selected)
    resetTokenExpires : Date // optional
    verificationToken : string // optional & unselected in user search query by default (can be selected)
    verificationTokenExpires : Date // optional 
    timestamps: true
}
```

**Organization schema**

```javascript
{
    _id:ObjectId() // auto-generated
    name:string // required & trimed
    slug: string // unique & required , lowercase & trimed
    description: string // optional , default: "" & trimed
    logo: string // optional, default: ""
    owner: ObjectId() // ref : "User" , required
    totalTeamMembers : number // default: 1
    totalProjects : number // default: 0
    isDeleted : boolean // default: false
    isActive : boolean // default: true
    timestamps: true 
}
// indexes
organizationSchema.index({ owner: 1, isDeleted: 1, isActive: 1 });
```

**Project schema**

```javascript
{
    _id:ObjectId() // auto-generated
    name:string // required & trimed
    description: string // optional , default: "" & trimed
    slug: string // required , lowercase & trimed
    organization: ObjectId() // ref : "Organization" , required
    owner: ObjectId() // ref : "User" , required
    status: string // enum: ["active", "completed", "on-hold", "archived"], default: "active"
    isArchived: boolean // default: false
    isDeleted: boolean // default: false
    timestamps: true 
}
// indexes
projectSchema.index({ organization: 1, slug: 1 });
projectSchema.index({ organization: 1, isDeleted: 1, isArchived: 1 });
```

**Member schema**

```javascript
{
    _id:ObjectId() // auto-generated
    organization: ObjectId() // ref : "Organization" , required
    user: ObjectId() // ref : "User" , required
    title: string // default: "Member" & trimed
    role: string // enum: ["owner", "admin", "editor", "viewer"], default: "viewer"
    isSuspended : boolean // default: false
    isDeleted : boolean // default: false
    timestamps: true 
}
// indexes
memberSchema.index({ organization: 1, user: 1 });
```

**Board schema**

```javascript
{
    _id:ObjectId() // auto-generated
    name: string // required & trimed
    description: string // optional, default: "" & trimed
    project: ObjectId() // ref: "Project", required
    organization: ObjectId() // ref: "Organization", required
    createdBy: ObjectId() // ref: "User", required
    isDeleted: boolean // default: false
    timestamps: true
}
// indexes
boardSchema.index({ project: 1, isDeleted: 1 });
boardSchema.index({ organization: 1, isDeleted: 1 });
```

**List schema**

```javascript
{
    _id:ObjectId() // auto-generated
    name: string // required & trimed
    board: ObjectId() // ref: "Board", required
    project: ObjectId() // ref: "Project", required
    organization: ObjectId() // ref: "Organization", required
    position: number // default: 0
    isDeleted: boolean // default: false
    timestamps: true
}
// indexes
listSchema.index({ board: 1, position: 1, isDeleted: 1 });
listSchema.index({ project: 1, isDeleted: 1 });
```

**Card schema**

```javascript
// sub-schemas
// Checklist Item Schema
{
    _id:ObjectId() // auto-generated
    text: string // required & trimed
    isCompleted: boolean // default: false
    timestamps: true
}

// Label Schema
{
    _id:ObjectId() // auto-generated
    text: string // required & trimed
    color: string // default: "#3b82f6"
}

// Attachment Schema
{
    _id:ObjectId() // auto-generated
    name: string // required
    url: string // required
    fileType: string // default: ""
    size: number // default: 0
    timestamps: true
}

// Main Card Schema
{
    _id:ObjectId() // auto-generated
    title: string // required & trimed
    description: string // optional, default: "" & trimed
    list: ObjectId() // ref: "List", required
    board: ObjectId() // ref: "Board", required
    project: ObjectId() // ref: "Project", required
    organization: ObjectId() // ref: "Organization", required
    position: number // default: 0
    priority: string // enum: ["low", "medium", "high", "urgent"], default: "medium"
    dueDate: Date // optional, default: null
    labels: [labelSchema] // array of label objects
    assignees: [ObjectId()] // ref: "User"
    checklist: [checklistItemSchema] // array of checklist item objects
    attachments: [attachmentSchema] // array of attachment objects
    isArchived: boolean // default: false
    isDeleted: boolean // default: false
    createdBy: ObjectId() // ref: "User", required
    timestamps: true
}
// indexes
cardSchema.index({ list: 1, position: 1, isDeleted: 1 });
cardSchema.index({ board: 1, isDeleted: 1, isArchived: 1 });
cardSchema.index({ project: 1, isDeleted: 1 });
cardSchema.index({ organization: 1, isDeleted: 1 });
```

**Comment schema**

```javascript
{
    _id:ObjectId() // auto-generated
    card: ObjectId() // ref: "Card", required
    user: ObjectId() // ref: "User", required
    text: string // required & trimed
    isEdited: boolean // default: false
    isDeleted: boolean // default: false
    timestamps: true
}
// indexes
commentSchema.index({ card: 1, isDeleted: 1, createdAt: 1 });
```

**Activity schema**

```javascript
{
    _id:ObjectId() // auto-generated
    user: ObjectId() // ref: "User", required
    action: string // required
    details: string // required
    card: ObjectId() // ref: "Card", optional
    project: ObjectId() // ref: "Project", required
    organization: ObjectId() // ref: "Organization", required
    timestamps: true
}
// indexes
activitySchema.index({ project: 1, createdAt: -1 });
activitySchema.index({ organization: 1, createdAt: -1 });
activitySchema.index({ card: 1, createdAt: -1 });
```

**Notification schema**

```javascript
{
    _id:ObjectId() // auto-generated
    recipient: ObjectId() // ref: "User", required
    sender: ObjectId() // ref: "User", optional
    type: string // enum: ["assignment", "comment", "mention", "invitation", "system"], default: "assignment"
    title: string // required & trimed
    message: string // required & trimed
    link: string // default: ""
    isRead: boolean // default: false
    organization: ObjectId() // ref: "Organization", optional
    project: ObjectId() // ref: "Project", optional
    card: ObjectId() // ref: "Card", optional
    timestamps: true
}
// indexes
notificationSchema.index({ recipient: 1, isRead: 1, createdAt: -1 });
```

**Invitation schema**

```javascript
{
    _id:ObjectId() // auto-generated
    to: ObjectId() // ref: "User", required
    from: ObjectId() // ref: "Member", required
    organization: ObjectId() // ref: "Organization", required
    role: string // enum: ["owner", "admin", "editor", "viewer"], required
    status: string // enum: ["pending", "accepted", "rejected"], default: "pending"
    token: string // required & unselected by default
    timestamps: true
}
```

**Document schema (PRD / FRD)**

```javascript
{
    _id: ObjectId() // auto-generated
    title: string // required & trimed
    type: string // enum: ["prd", "frd"], required
    status: string // enum: ["draft", "in-review", "approved", "archived"], default: "draft"
    content: string // default: ""
    project: ObjectId() // ref: "Project", required
    organization: ObjectId() // ref: "Organization", required
    author: ObjectId() // ref: "User", required
    isDeleted: boolean // default: false
    timestamps: true
}
// indexes
documentSchema.index({ project: 1, type: 1, isDeleted: 1 });
documentSchema.index({ organization: 1, isDeleted: 1 });
```

**Wireframe schema (Mockups / Prototypes)**

```javascript
{
    _id: ObjectId() // auto-generated
    title: string // required & trimed
    description: string // optional, default: "" & trimed
    deviceType: string // enum: ["desktop", "mobile", "tablet", "responsive"], default: "desktop"
    type: string // enum: ["upload", "figma", "external", "scratch"], default: "scratch"
    imageUrl: string // optional, default: "" & trimed
    embedUrl: string // optional, default: "" & trimed
    version: string // default: "v1.0" & trimed
    status: string // enum: ["concept", "in-review", "approved", "hand-off"], default: "concept"
    tags: [string] // optional
    project: ObjectId() // ref: "Project", required
    organization: ObjectId() // ref: "Organization", required
    createdBy: ObjectId() // ref: "User", required
    isDeleted: boolean // default: false
    timestamps: true
}
// indexes
wireframeSchema.index({ project: 1, isDeleted: 1 });
wireframeSchema.index({ organization: 1, isDeleted: 1 });
```

**Milestone schema (Roadmap & Deliverables)**

```javascript
{
    _id: ObjectId() // auto-generated
    title: string // required & trimed
    description: string // optional, default: "" & trimed
    status: string // enum: ["planned", "in-progress", "completed", "delayed"], default: "planned"
    quarter: string // default: "Q1" & trimed
    progress: number // min: 0, max: 100, default: 0
    startDate: Date // optional, default: null
    targetDate: Date // optional, default: null
    deliverables: [
        {
            title: string // required & trimed
            isCompleted: boolean // default: false
        }
    ]
    project: ObjectId() // ref: "Project", required
    organization: ObjectId() // ref: "Organization", required
    owner: ObjectId() // ref: "User", required
    isDeleted: boolean // default: false
    timestamps: true
}
// indexes
milestoneSchema.index({ project: 1, isDeleted: 1 });
milestoneSchema.index({ organization: 1, isDeleted: 1 });
```

