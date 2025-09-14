graph TD
    %% User Registration Flow
    A[User Opens App] --> B{User Type?}
    B -->|Customer| C[Customer Registration]
    B -->|Driver| D[Driver Registration]
    
    C --> C1[Enter Name, Email, Phone, Password]
    C1 --> C2[Account Created & JWT Token Generated]
    C2 --> C3[Customer Dashboard]
    
    D --> D1[Enter Basic Info + License Details]
    D1 --> D2[Account Created - Pending Verification]
    D2 --> D3[Upload Documents]
    D3 --> D4[Admin Review Required]
    
    %% Admin Verification Flow
    D4 --> E[Admin Dashboard]
    E --> E1[Review Driver Documents]
    E1 --> E2{Approve Driver?}
    E2 -->|Yes| E3[Driver Verified & Notified]
    E2 -->|No| E4[Driver Rejected & Notified]
    
    E3 --> F[Driver Can Go Online]
    E4 --> D3
    
    %% Vehicle Management Flow
    F --> G[Admin Adds Vehicles to System]
    G --> H[Admin Assigns Vehicle to Driver]
    H --> I[Driver Profile Updated with Vehicle]
    
    %% Driver Going Online
    I --> J[Driver Updates Status to Online]
    J --> K[Driver Updates Location]
    K --> L[Driver Available for Trips]
    
    %% Trip Booking Flow
    C3 --> M[Customer Books Trip]
    M --> M1[Enter Pickup & Destination]
    M1 --> M2[Select Vehicle Type]
    M2 --> M3[Choose Payment Method]
    M3 --> M4[Calculate Estimated Fare]
    M4 --> M5[Trip Created with Status: 'requested']
    
    %% Driver Search & Assignment
    M5 --> N[System Searches for Nearby Drivers]
    N --> N1[Filter by Vehicle Type & Availability]
    N1 --> N2{Drivers Found?}
    
    N2 -->|No| N3[Trip Status: 'no_driver_found']
    N2 -->|Yes| N4[Send Trip Requests to Drivers]
    
    N3 --> N5[Notify Customer - Try Again Later]
    
    N4 --> O[Trip Status: 'searching']
    O --> O1[Drivers Receive Trip Notification]
    O1 --> O2{Driver Accepts?}
    
    O2 -->|No| O3[Wait for Other Drivers]
    O2 -->|Yes| O4[Trip Status: 'accepted']
    
    O3 --> P{2 Min Timeout?}
    P -->|Yes| N3
    P -->|No| O1
    
    %% Trip Execution Flow
    O4 --> Q[Driver Status: 'busy']
    Q --> Q1[Customer Notified with Driver Details]
    Q1 --> R[Driver Navigates to Pickup]
    R --> R1[Driver Arrives at Pickup]
    R1 --> R2[Driver Updates Status: 'driver_arrived']
    R2 --> R3[Customer Notified of Arrival]
    
    R3 --> S[Customer Gets in Vehicle]
    S --> S1[Driver Starts Trip]
    S1 --> S2[Trip Status: 'in_progress']
    S2 --> S3[Real-time Location Tracking]
    
    S3 --> T[Driver Reaches Destination]
    T --> T1[Driver Ends Trip]
    T1 --> T2[Calculate Final Fare]
    T2 --> T3[Trip Status: 'completed']
    T3 --> T4[Driver Status: 'online']
    
    %% Payment Processing Flow
    T3 --> U{Payment Method?}
    
    U -->|Cash| U1[Payment Status: 'completed']
    U1 --> U2[Update Driver Earnings]
    
    U -->|PayPal| V[Create PayPal Order]
    V --> V1[Customer Redirected to PayPal]
    V1 --> V2{Payment Successful?}
    V2 -->|Yes| V3[Capture PayPal Payment]
    V2 -->|No| V4[Payment Status: 'failed']
    V3 --> V5[Payment Status: 'completed']
    V5 --> U2
    
    U -->|Wallet| W[Check Wallet Balance]
    W --> W1{Sufficient Balance?}
    W1 -->|Yes| W2[Deduct from Customer Wallet]
    W1 -->|No| W3[Payment Status: 'failed']
    W2 --> W4[Add to Driver Wallet]
    W4 --> U2
    
    %% Post-Trip Flow
    U2 --> X[Send Payment Confirmation Email]
    X --> Y[Update Trip Statistics]
    Y --> Z[Trip Complete - Ready for Rating]
    
    %% Rating System
    Z --> Z1[Customer Can Rate Driver]
    Z --> Z2[Driver Can Rate Customer]
    Z1 --> Z3[Update Driver Rating]
    Z2 --> Z4[Update Customer Rating]
    
    %% Additional Flows
    
    %% Trip Cancellation Flow
    M5 --> CANCEL1[Customer/Driver Cancels Trip]
    O4 --> CANCEL1
    S2 --> CANCEL1
    CANCEL1 --> CANCEL2[Calculate Cancellation Fee]
    CANCEL2 --> CANCEL3[Trip Status: 'cancelled']
    CANCEL3 --> CANCEL4[Update User Stats]
    CANCEL4 --> CANCEL5[Send Notifications]
    
    %% Refund Flow
    V5 --> REFUND1[Refund Request]
    REFUND1 --> REFUND2[Admin Approves Refund]
    REFUND2 --> REFUND3[Process PayPal/Wallet Refund]
    REFUND3 --> REFUND4[Update Payment Status: 'refunded']
    
    %% Real-time Communication
    L --> SOCKET[Socket.IO Connection Established]
    Q1 --> SOCKET
    R2 --> SOCKET
    S3 --> SOCKET
    SOCKET --> RT[Real-time Updates Between Customer & Driver]
    
    %% Admin Monitoring
    Y --> ADMIN[Admin Analytics Dashboard]
    ADMIN --> ADMIN1[Monitor Trip Statistics]
    ADMIN --> ADMIN2[Payment Reports]
    ADMIN --> ADMIN3[Driver Performance]
    ADMIN --> ADMIN4[Customer Analytics]
    
    %% Email Notifications
    C2 --> EMAIL1[Welcome Email]
    E3 --> EMAIL2[Driver Approval Email]
    X --> EMAIL3[Payment Confirmation]
    REFUND4 --> EMAIL4[Refund Notification]
    
    %% Error Handling
    V4 --> ERROR1[Retry Payment Options]
    W3 --> ERROR2[Add Money to Wallet]
    N5 --> ERROR3[Suggest Different Vehicle Type]
    
    style A fill:#e1f5fe
    style C3 fill:#e8f5e8
    style F fill:#fff3e0
    style O4 fill:#fce4ec
    style T3 fill:#f3e5f5
    style U2 fill:#e0f2f1