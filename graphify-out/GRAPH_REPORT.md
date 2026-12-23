# Graph Report - fixer-frontend-erp  (2026-12-23)

## Corpus Check
- 272 files · ~190,850 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 12 file(s) not represented in the graph (top: (none) 6, .css 4, .log 1)

## Summary
- 1566 nodes · 4375 edges · 82 communities (75 shown, 7 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 7 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `ff409d71`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- config.ts
- ShopDesktopHome.tsx
- lucide-react
- ApplianceDetail.tsx
- SparePartsPage.tsx
- my-bookings/page.tsx
- SparePartsEnquiryForm.tsx
- LoginPageClient.tsx
- BookingForm.tsx
- next
- settlements/[id]/page.tsx
- package.json
- useLoad
- JoinForm.tsx
- ShopMaintenanceGate.tsx
- compilerOptions
- components.json
- steps
- hiring/page.tsx
- Navbar
- components/SearchBar.tsx
- dependencies
- HeroOffersCarousel.tsx
- ShopDock.tsx
- ShopNavbar.tsx
- ACFilterDrawer.tsx
- next
- pay/page.tsx
- ACFilterSidebar.tsx
- ACDetailDesktop.tsx
- ACDetailMobile.tsx
- admin/page.tsx
- erp.ts
- AdminOrdersList.tsx
- config.ts
- customer-history.ts
- OrderDetailsClient.tsx
- ShopProductCard
- erp-ui.tsx
- ACProductOverview.tsx
- app/layout.tsx
- utils.ts
- erp/page.tsx
- appliance-mappings/page.tsx
- [date]/page.tsx
- services/[slug]/page.tsx
- scripts
- apiFetch
- LeadFormModal.tsx
- TechnicianAuthContext.tsx
- ComingSoonPage.tsx
- cloudinary.ts
- InstallationAddon.tsx
- postcss.config.mjs
- quality-checks.sh
- api-client.ts
- ACSpecsTable.tsx
- technician-api.ts
- react
- people/page.tsx
- checkout/page.tsx
- ShopPartHelpForm.tsx
- SparePartDetail.tsx
- my-bookings/page.tsx
- reports/page.tsx
- useTechnicianAuth
- [customerId]/page.tsx
- technician.ts
- app/orders/page.tsx
- vitest
- cn
- ACDetailAccordion.tsx
- ProductGrid.tsx
- ShopSearchDialog.tsx
- ACProductCard.tsx
- ACDescriptionSections.tsx
- ApplianceCategoryCard.tsx
- ACFeatureList.tsx

## God Nodes (most connected - your core abstractions)
1. `react` - 128 edges
2. `useAuth()` - 116 edges
3. `next` - 115 edges
4. `lucide-react` - 53 edges
5. `apiFetch()` - 48 edges
6. `useLoad()` - 41 edges
7. `Act()` - 37 edges
8. `DataTable()` - 37 edges
9. `useActions()` - 36 edges
10. `API_URL` - 35 edges

## Surprising Connections (you probably didn't know these)
- `BookingContextType` --references--> `PendingBookingDraft`  [EXTRACTED]
  app/context/BookingContext.tsx → app/lib/pending-booking.ts
- `ShopAllProductsPage()` --indirect_call--> `toShopCardProduct()`  [INFERRED]
  app/components/shop/ShopAllProductsPage.tsx → app/lib/shop-card.ts
- `AdminOpsPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/ops/page.tsx → app/context/AuthContext.tsx
- `AdminShopSettingsPage()` --calls--> `useAuth()`  [EXTRACTED]
  app/admin/shop-settings/page.tsx → app/context/AuthContext.tsx
- `LoginFormInner()` --calls--> `GoogleSignInButton()`  [EXTRACTED]
  app/login/LoginPageClient.tsx → app/components/GoogleSignInButton.tsx

## Import Cycles
- None detected.

## Communities (82 total, 7 thin omitted)

### Community 0 - "config.ts"
Cohesion: 0.05
Nodes (85): AddPartModal(), catalogRupees(), formatRupees(), BookingDetailPage(), EMPTY_TECHNICIANS, EMPTY_VISIT, formatVisitDate(), formatVisitTime() (+77 more)

### Community 1 - "ShopDesktopHome.tsx"
Cohesion: 0.15
Nodes (11): presentation, APPLIANCES, brandsOf(), POPULAR_PART_SEARCHES, ProductRail(), PROMISES, SectionHeader(), ShopDesktopHome() (+3 more)

### Community 2 - "lucide-react"
Cohesion: 0.14
Nodes (12): ACMobileImageGalleryProps, ACImageGalleryProps, Badge(), TrustBadgeStrip(), TrustBadgeStripProps, mergePages(), ShopAllProductsPage(), Props (+4 more)

### Community 3 - "ApplianceDetail.tsx"
Cohesion: 0.13
Nodes (27): sanitizeProductHtml(), Accordion(), Appliance, ApplianceDetail(), formatSpecValue(), humanizeKey(), inr(), InstallOption (+19 more)

### Community 4 - "SparePartsPage.tsx"
Cohesion: 0.07
Nodes (41): ApplianceShopPage(), CATEGORIES, CATEGORY_API_TYPE, FilterOptions(), Filters, SortKey, SORTS, Category (+33 more)

### Community 5 - "my-bookings/page.tsx"
Cohesion: 0.10
Nodes (35): AdminApplianceOrderDetailPage(), AdminOrderDetail(), storedSupplyType(), AdminSparePartOrderDetailPage(), openPartBill(), amountInWords(), convertWhole(), threeDigits() (+27 more)

### Community 6 - "SparePartsEnquiryForm.tsx"
Cohesion: 0.12
Nodes (24): ACTechnicalDescription(), ACTechnicalDescriptionProps, hasTechnicalDescription(), LegacySpecsTables(), SectionHeading(), SpecsTable(), TechnicalSection(), TechnicalSectionProps (+16 more)

### Community 7 - "LoginPageClient.tsx"
Cohesion: 0.18
Nodes (21): PendingBookingConfirmDialog(), Props, isValidPhone(), normalizePhone(), BOOKING_FLOW_SOURCE, clearPendingBookingDraft(), hasPendingBookingDraft(), loadPendingBookingDraft() (+13 more)

### Community 8 - "BookingForm.tsx"
Cohesion: 0.12
Nodes (24): BookingForm(), BookingFormProps, Choice(), fromISO(), getServiceNow(), iconFor(), IconInput(), isSlotAvailable() (+16 more)

### Community 9 - "next"
Cohesion: 0.08
Nodes (12): ACDetailStickyBarProps, ACProduct, ACProductCardMobile(), ACProductCardMobileProps, formatAcType(), ACSortBar(), getSortIcon(), SORT_OPTIONS (+4 more)

### Community 10 - "settlements/[id]/page.tsx"
Cohesion: 0.07
Nodes (72): actionTitle(), AdminSettlementDetailPage(), Confirmation, confirmationDetailsFor(), createAdjustmentIdempotencyKey(), DraftAction, DraftDialog(), DraftDialogProps (+64 more)

### Community 11 - "package.json"
Cohesion: 0.11
Nodes (25): eslintConfig, devDependencies, eslint@^9, eslint-config-next@16.4.6, prettier@3.10.1, tailwindcss@^4, @tailwindcss/postcss@^4, @types/js-cookie@^3.0.6 (+17 more)

### Community 12 - "useLoad"
Cohesion: 0.27
Nodes (33): BookingMoney(), Act(), Badge(), DataTable(), errorText(), num(), PartPicker(), useActions() (+25 more)

### Community 13 - "JoinForm.tsx"
Cohesion: 0.08
Nodes (45): GoogleSignInButton(), Props, codeOf(), Field(), FIRST_APPLIANCES, Heading(), JoinForm(), Note() (+37 more)

### Community 14 - "ShopMaintenanceGate.tsx"
Cohesion: 0.24
Nodes (8): CartLayout(), CheckoutLayout(), ShopMaintenanceGate(), ShopMaintenanceScreen(), getShopStatus(), ShopStatus, OrdersLayout(), ShopLayout()

### Community 15 - "compilerOptions"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 16 - "components.json"
Cohesion: 0.11
Nodes (17): aliases, components, hooks, lib, ui, utils, iconLibrary, rsc (+9 more)

### Community 17 - "steps"
Cohesion: 0.08
Nodes (25): env, name, runs-on, steps, timeout-minutes, concurrency, cancel-in-progress, group (+17 more)

### Community 18 - "hiring/page.tsx"
Cohesion: 0.12
Nodes (30): Icon(), IconAct(), Loading(), Applicant(), ApplicantPage(), Checks(), Facts(), HiringPage() (+22 more)

### Community 19 - "Navbar"
Cohesion: 0.16
Nodes (19): FixxerLogo(), FixxerLogoProps, EXPLORE_LINKS, Footer(), LEGAL_LINKS, LINK_TABS, LinkTab(), MobileBottomNav() (+11 more)

### Community 20 - "components/SearchBar.tsx"
Cohesion: 0.17
Nodes (8): IndiaMartHero(), SearchBar(), SearchBarProps, SearchSuggestion, SuggestionGroups, ApplianceTypeCategory, fetchSuggestions(), SparePart

### Community 21 - "dependencies"
Cohesion: 0.13
Nodes (15): dependencies, js-cookie@^3.0.5, lucide-react@^0.544.0, motion@^14.6.0, next@16.4.6, radix-ui@^1.8.1, react@19.2.4, react-dom@19.2.4 (+7 more)

### Community 22 - "HeroOffersCarousel.tsx"
Cohesion: 0.24
Nodes (8): Hero(), TRUST_ITEMS, CAROUSEL_IMAGES, HeroOffersCarousel(), ApiOffer, getHomeOffers(), getShopOffers(), isSafeOfferHref()

### Community 23 - "ShopDock.tsx"
Cohesion: 0.30
Nodes (11): DockButton(), DockItem, ShopDock(), ShopDockProps, Separator(), Tooltip(), TooltipContent(), TooltipProvider() (+3 more)

### Community 24 - "ShopNavbar.tsx"
Cohesion: 0.17
Nodes (15): SHOP_PATHS, TRUST_POINTS, ShopCategorySwitch(), ShopHero(), ShopHomePage(), AC_SERVICE_IMAGE, isAppliancesShopRoute(), isShopRoute() (+7 more)

### Community 25 - "ACFilterDrawer.tsx"
Cohesion: 0.23
Nodes (12): ACFilterDrawer(), CAPACITY_OPTIONS, ChoiceButton(), DEFAULT_FILTERS, FilterSection(), FilterState, getActiveFilterCount(), getFiltersFromParams() (+4 more)

### Community 26 - "next"
Cohesion: 0.21
Nodes (11): DifferenceSection(), POINTS, FloatingCallButton(), HiringBanner(), isHiring(), HomeShopSection(), InsuranceBanner(), ServicePickerSection() (+3 more)

### Community 27 - "pay/page.tsx"
Cohesion: 0.16
Nodes (17): technicianOptions(), useTechnicians(), APPLIES, decide(), labelIn(), MODES, PayRequest, payText() (+9 more)

### Community 28 - "ACFilterSidebar.tsx"
Cohesion: 0.25
Nodes (10): ACFilterSidebar(), CAPACITY_OPTIONS, ChoiceButton(), DEFAULT_FILTERS, FilterSection(), FilterState, getFiltersFromParams(), PriceInput() (+2 more)

### Community 29 - "ACDetailDesktop.tsx"
Cohesion: 0.33
Nodes (9): ACDetailDesktop(), ACDetailDesktopProps, ACProduct, DecisionCard(), formatAcType(), formatSpecificationKey(), SectionHeading(), ServiceCard() (+1 more)

### Community 30 - "ACDetailMobile.tsx"
Cohesion: 0.33
Nodes (9): ACDetailMobile(), ACDetailMobileProps, ACProduct, formatAcType(), formatSpecificationKey(), InfoTile(), Reason(), SectionHeading() (+1 more)

### Community 31 - "admin/page.tsx"
Cohesion: 0.11
Nodes (25): AdminDashboardPage(), badgeClass(), BookingSearchResult, count(), DashboardStats, DATE_PRESETS, DaySchedule, FollowUp (+17 more)

### Community 32 - "erp.ts"
Cohesion: 0.14
Nodes (18): Expense, METHODS, PayForm(), Payment, Receipt, addDays(), addsUp(), canOpen() (+10 more)

### Community 33 - "AdminOrdersList.tsx"
Cohesion: 0.39
Nodes (5): AdminApplianceOrdersPage(), AdminOrdersList(), OrderType, STATUSES, AdminSparePartOrdersPage()

### Community 34 - "config.ts"
Cohesion: 0.11
Nodes (18): AdminOffersPage(), campaignStatus(), dateTimeInput(), EMPTY_FORM, Field(), Offer, OfferForm, AdminOpsPage() (+10 more)

### Community 35 - "customer-history.ts"
Cohesion: 0.16
Nodes (17): ApplianceMappingSearchResult, ApplianceServiceTimeline, BookingApplianceReference, CustomerHistoryAppliance, CustomerHistoryTimelineEvent, CustomerProfile, CustomerServiceBooking, CustomerServiceHistory (+9 more)

### Community 36 - "OrderDetailsClient.tsx"
Cohesion: 0.14
Nodes (19): Cart, CartItem, CartPage(), Coupon, InstallOption, money(), Quote, date() (+11 more)

### Community 37 - "ShopProductCard"
Cohesion: 0.19
Nodes (15): RelatedParts(), SparePart, ShopApplianceCategories(), mobileTrust, ShopAppliancePromo(), selectDeals(), ShopDealsSection(), ShopLandingSections() (+7 more)

### Community 38 - "erp-ui.tsx"
Cohesion: 0.18
Nodes (14): AccountPage(), Field(), FormDialog(), FormSpec, FormValues, Head, Notice(), Option (+6 more)

### Community 39 - "ACProductOverview.tsx"
Cohesion: 0.43
Nodes (7): ACProductOverview(), ACProductOverviewProps, Benefit(), formatCurrency(), formatText(), Highlight(), toNumber()

### Community 40 - "app/layout.tsx"
Cohesion: 0.13
Nodes (17): AppliancesSection(), BookingModal(), DESKTOP_POINTS, GoogleAuthProvider(), AuthProvider(), BookingContext, BookingContextType, BookingProvider() (+9 more)

### Community 41 - "utils.ts"
Cohesion: 0.32
Nodes (6): AdminSparePartsPage(), formatPrice(), clsx@^2.1.1, tailwind-merge@^3.5.0, clsx, tailwind-merge

### Community 42 - "erp/page.tsx"
Cohesion: 0.16
Nodes (19): Cards(), Filter(), Case(), CasePromise, Desk(), DUE_FIELDS(), ErpPage(), EVENT_ICONS (+11 more)

### Community 43 - "appliance-mappings/page.tsx"
Cohesion: 0.28
Nodes (15): AdminApplianceMappingsContent(), AdminApplianceMappingsPage(), ApplianceTimeline(), displayDate(), EMPTY_PAGE, errorMessage(), addAppliancePhone(), ApplianceMappingListResponse (+7 more)

### Community 44 - "[date]/page.tsx"
Cohesion: 0.21
Nodes (21): AdminPerformanceDetailPage(), idText(), AdminPerformancePage(), emptyPage, Filters, SummaryRow(), ErrorState(), formatAmount() (+13 more)

### Community 45 - "services/[slug]/page.tsx"
Cohesion: 0.15
Nodes (13): getServiceImage(), Service, SERVICE_IMAGES, SERVICES, SubCategory, dynamic, ServicesPage(), ServicesClient() (+5 more)

### Community 46 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, lint, lint:check, prepare, start, test (+2 more)

### Community 47 - "apiFetch"
Cohesion: 0.24
Nodes (21): AdminPartRequestsPage(), bookingLabel(), createIdempotencyKey(), dateLabel(), outstandingIssued(), partName(), refId(), remainingToIssue() (+13 more)

### Community 49 - "LeadFormModal.tsx"
Cohesion: 0.32
Nodes (6): LeadForm(), LeadFormProps, LeadFormType, LeadFormModal(), LeadFormModalProps, LeadFormType

### Community 50 - "TechnicianAuthContext.tsx"
Cohesion: 0.17
Nodes (12): clearStoredSession(), TechnicianAuthContext, TechnicianAuthProvider(), TechnicianAuthValue, TechnicianRequest, ApiRequestOptions, TechnicianLayout(), links (+4 more)

### Community 52 - "cloudinary.ts"
Cohesion: 0.83
Nodes (3): optimizeCloudinaryUrl(), optimizeGalleryImages(), pickProductGalleryImages()

### Community 56 - "quality-checks.sh"
Cohesion: 0.53
Nodes (8): changed(), check_commits(), check_format(), check_secrets(), check_tests_hint(), fail(), quality-checks.sh script, warn()

### Community 57 - "api-client.ts"
Cohesion: 0.26
Nodes (9): API_BASE_URL, normalizeApiBaseUrl(), ApiError, ApiRoute, buildApiUrl(), getErrorMessage(), isRawBody(), normalizeRoute() (+1 more)

### Community 60 - "ACSpecsTable.tsx"
Cohesion: 0.48
Nodes (6): ACSpecsTable(), ACSpecsTableProps, formatValue(), humanise(), normalise(), SpecRow

### Community 61 - "technician-api.ts"
Cohesion: 0.19
Nodes (15): createIdempotencyKey(), query(), technicianApi(), TechnicianRequest, fields, labels, TechnicianJobSheetPage(), TechnicianTransactionsPage() (+7 more)

### Community 62 - "react"
Cohesion: 0.07
Nodes (34): AdminFeedbackPage(), AdminFeedbackView, AdminUser, FeedbackEntry, FollowUp, STATUSES, AdminLayout(), NAV_ITEMS (+26 more)

### Community 63 - "people/page.tsx"
Cohesion: 0.19
Nodes (15): FormField, Technician, Applications(), StageBadge(), Attendance, Day(), PayRun, Shift (+7 more)

### Community 64 - "checkout/page.tsx"
Cohesion: 0.36
Nodes (7): Cart, CheckoutPage(), Contact, Field(), money(), Quote, Row()

### Community 65 - "ShopPartHelpForm.tsx"
Cohesion: 0.36
Nodes (7): InfoStrip(), ReviewRow(), ShopPartHelpForm(), SparePartOption, Step, STEP_LABELS, StepHeading()

### Community 66 - "SparePartDetail.tsx"
Cohesion: 0.13
Nodes (19): CompatibilityChecker(), ModelsSheet(), Props, inr(), ProductSummary(), Props, Props, QuantityAddToCart() (+11 more)

### Community 67 - "my-bookings/page.tsx"
Cohesion: 0.16
Nodes (24): buildCustomerPricingSummary(), CUSTOMER_STATUS_STEPS, CustomerPricingSummary, CustomerStatusTone, CustomerStatusView, formatInr(), formatScheduleLabel(), formatVisitSlot() (+16 more)

### Community 68 - "reports/page.tsx"
Cohesion: 0.21
Nodes (17): PageHead(), Tabs(), useTab(), Hiring(), BankBoard, Board, MoneyPage(), Receipt (+9 more)

### Community 69 - "useTechnicianAuth"
Cohesion: 0.30
Nodes (12): useTechnicianAuth(), TechnicianJobDetailPage(), filters, TechnicianJobsPage(), TechnicianDashboard(), jobAddress(), jobCustomer(), jobId() (+4 more)

### Community 70 - "[customerId]/page.tsx"
Cohesion: 0.30
Nodes (12): CustomerBookingTimelineDetails(), dateLabel(), label(), primitiveEntries(), record(), AdminCustomerServiceHistoryPage(), dateLabel(), eventIcon() (+4 more)

### Community 71 - "technician.ts"
Cohesion: 0.15
Nodes (12): AddTechnicianPartRequest, ReturnInventoryPartRequest, TechnicianAddress, TechnicianCustomer, TechnicianInvoice, TechnicianJobSheetSaveRequest, TechnicianOtpResponse, TechnicianPartRequest (+4 more)

### Community 72 - "app/orders/page.tsx"
Cohesion: 0.24
Nodes (11): date(), Filter, hasInstallation(), money(), Order, OrderItem, OrdersPage(), orderSteps (+3 more)

### Community 73 - "vitest"
Cohesion: 0.25
Nodes (5): ADMIN_LIST_STATUS_ACTIONS, ADMIN_LIST_STATUS_FILTERS, TECHNICIAN_JOB_LIFECYCLE, vitest@^3.2.7, vitest

### Community 74 - "cn"
Cohesion: 0.25
Nodes (6): Badge(), badgeVariants, class-variance-authority@^0.7.1, cn@^0.5.0, class-variance-authority, cn

### Community 75 - "ACDetailAccordion.tsx"
Cohesion: 0.43
Nodes (7): AccordionItem(), AccordionItemProps, ACDetailAccordion(), ACDetailAccordionProps, formatValue(), humanise(), ServiceRow()

### Community 76 - "ProductGrid.tsx"
Cohesion: 0.36
Nodes (6): ProductCardSkeleton(), Props, ShopProductGridSkeleton(), ProductGrid(), Props, SparePart

### Community 77 - "ShopSearchDialog.tsx"
Cohesion: 0.25
Nodes (6): itemClass, PageItem, PAGES, ShopSearchDialogProps, cmdk@^1.1.1, cmdk

### Community 78 - "ACProductCard.tsx"
Cohesion: 0.47
Nodes (5): ACProduct, ACProductCard(), ACProductCardProps, formatAcType(), SpecChip()

### Community 79 - "ACDescriptionSections.tsx"
Cohesion: 0.60
Nodes (4): ACDescriptionSections(), ACDescriptionSectionsProps, SectionHeading(), ServiceCard()

### Community 80 - "ApplianceCategoryCard.tsx"
Cohesion: 0.40
Nodes (3): APPLIANCE_CATEGORY_IMAGES, ApplianceCategory, ApplianceCategoryCardProps

### Community 81 - "ACFeatureList.tsx"
Cohesion: 0.67
Nodes (3): ACFeatureList(), ACFeatureListProps, formatValue()

## Knowledge Gaps
- **7 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `react` connect `react` to `config.ts`, `ShopDesktopHome.tsx`, `lucide-react`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `next`, `settlements/[id]/page.tsx`, `package.json`, `useLoad`, `JoinForm.tsx`, `ShopMaintenanceGate.tsx`, `hiring/page.tsx`, `Navbar`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `ShopNavbar.tsx`, `ACFilterDrawer.tsx`, `next`, `pay/page.tsx`, `ACFilterSidebar.tsx`, `admin/page.tsx`, `erp.ts`, `AdminOrdersList.tsx`, `config.ts`, `OrderDetailsClient.tsx`, `ShopProductCard`, `erp-ui.tsx`, `app/layout.tsx`, `utils.ts`, `erp/page.tsx`, `appliance-mappings/page.tsx`, `[date]/page.tsx`, `services/[slug]/page.tsx`, `apiFetch`, `LeadFormModal.tsx`, `TechnicianAuthContext.tsx`, `technician-api.ts`, `people/page.tsx`, `checkout/page.tsx`, `ShopPartHelpForm.tsx`, `SparePartDetail.tsx`, `my-bookings/page.tsx`, `reports/page.tsx`, `useTechnicianAuth`, `[customerId]/page.tsx`, `app/orders/page.tsx`, `cn`, `ACDetailAccordion.tsx`, `ShopSearchDialog.tsx`?**
  _High betweenness centrality (0.281) - this node is a cross-community bridge._
- **Should `config.ts` be split into smaller, more focused modules?**
  _Cohesion score 0.05380333951762523 - nodes in this community are weakly interconnected._
- **Why does `next` connect `next` to `config.ts`, `ShopDesktopHome.tsx`, `lucide-react`, `ApplianceDetail.tsx`, `SparePartsPage.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `settlements/[id]/page.tsx`, `package.json`, `useLoad`, `JoinForm.tsx`, `hiring/page.tsx`, `Navbar`, `components/SearchBar.tsx`, `dependencies`, `HeroOffersCarousel.tsx`, `ShopDock.tsx`, `ShopNavbar.tsx`, `ACFilterDrawer.tsx`, `next`, `pay/page.tsx`, `ACFilterSidebar.tsx`, `ACDetailDesktop.tsx`, `ACDetailMobile.tsx`, `admin/page.tsx`, `AdminOrdersList.tsx`, `config.ts`, `OrderDetailsClient.tsx`, `ShopProductCard`, `erp-ui.tsx`, `app/layout.tsx`, `utils.ts`, `erp/page.tsx`, `appliance-mappings/page.tsx`, `[date]/page.tsx`, `services/[slug]/page.tsx`, `apiFetch`, `TechnicianAuthContext.tsx`, `technician-api.ts`, `react`, `people/page.tsx`, `checkout/page.tsx`, `ShopPartHelpForm.tsx`, `SparePartDetail.tsx`, `my-bookings/page.tsx`, `reports/page.tsx`, `useTechnicianAuth`, `[customerId]/page.tsx`, `app/orders/page.tsx`, `ShopSearchDialog.tsx`, `ACProductCard.tsx`, `ApplianceCategoryCard.tsx`?**
  _High betweenness centrality (0.257) - this node is a cross-community bridge._
- **Should `lucide-react` be split into smaller, more focused modules?**
  _Cohesion score 0.1368421052631579 - nodes in this community are weakly interconnected._
- **Why does `useAuth()` connect `react` to `config.ts`, `ApplianceDetail.tsx`, `my-bookings/page.tsx`, `SparePartsEnquiryForm.tsx`, `LoginPageClient.tsx`, `BookingForm.tsx`, `settlements/[id]/page.tsx`, `useLoad`, `JoinForm.tsx`, `ShopMaintenanceGate.tsx`, `Navbar`, `pay/page.tsx`, `admin/page.tsx`, `erp.ts`, `AdminOrdersList.tsx`, `config.ts`, `OrderDetailsClient.tsx`, `ShopProductCard`, `erp-ui.tsx`, `utils.ts`, `erp/page.tsx`, `appliance-mappings/page.tsx`, `[date]/page.tsx`, `apiFetch`, `LeadFormModal.tsx`, `people/page.tsx`, `checkout/page.tsx`, `ShopPartHelpForm.tsx`, `SparePartDetail.tsx`, `my-bookings/page.tsx`, `reports/page.tsx`, `[customerId]/page.tsx`, `app/orders/page.tsx`?**
  _High betweenness centrality (0.106) - this node is a cross-community bridge._
- **Should `ApplianceDetail.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.12834224598930483 - nodes in this community are weakly interconnected._
- **Should `SparePartsPage.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.06862745098039216 - nodes in this community are weakly interconnected._