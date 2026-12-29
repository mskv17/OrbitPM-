import { test, expect } from "@playwright/test";
import { loginUser, navigateToOrbitProject, switchProjectTab } from "./fixtures/test-helpers.js";

test.describe("Product Management Platform (PRD, FRD, Wireframes, Roadmap)", () => {
  test.beforeEach(async ({ page }) => {
    await loginUser(page);
    await navigateToOrbitProject(page);
  });

  /* -------------------------------------------------------------------------- */
  /* PRD (Product Requirement Documents)                                        */
  /* -------------------------------------------------------------------------- */
  test("PRD View: should list product specifications, search, and open reader/editor", async ({ page }) => {
    await switchProjectTab(page, "PRD (Product Specs)");
    await expect(page).toHaveURL(/.*tab=prd/);

    // Verify seeded PRD document card is visible
    const prdCard = page.locator('text="OrbitPM Platform Overview & Scope PRD"').first();
    await expect(prdCard).toBeVisible({ timeout: 10000 });

    // Test Search filter
    const searchInput = page.locator('input[placeholder*="Search PRDs"]').first();
    await expect(searchInput).toBeVisible();
    await searchInput.fill("Collaboration");
    await page.waitForTimeout(400);

    await expect(page.locator('text="Real-Time Collaboration & Sockets PRD"').first()).toBeVisible();

    // Clear search
    await searchInput.fill("");
    await page.waitForTimeout(400);

    // Open Document Reader Modal
    await prdCard.click();
    await expect(page.locator('h2:has-text("OrbitPM Platform Overview & Scope PRD")')).toBeVisible({ timeout: 8000 });
    await expect(page.locator("text=Problem Statement").first()).toBeVisible();

    // Close reader modal
    const closeBtn = page.locator('button:has-text("Close Reader"), button[aria-label="Close"]').first();
    await closeBtn.click();
    await page.waitForTimeout(300);

    // Open Document Editor Modal
    const newPrdBtn = page.locator('button:has-text("New PRD")');
    await expect(newPrdBtn).toBeVisible();
    await newPrdBtn.click();

    // Verify editor controls
    await expect(page.locator('h2:has-text("Create New PRD"), h2:has-text("New PRD")')).toBeVisible({ timeout: 6000 });
    await expect(page.locator('button:has-text("Preview")').first()).toBeVisible();
    await expect(page.locator('button:has-text("PRD Template")').first()).toBeVisible();

    // Close editor modal
    await page.locator('button:has-text("Cancel")').first().click();
  });

  /* -------------------------------------------------------------------------- */
  /* FRD (Functional & Technical Specifications)                                */
  /* -------------------------------------------------------------------------- */
  test("FRD View: should list technical specs and open technical document viewer", async ({ page }) => {
    await switchProjectTab(page, "FRD (Technical)");
    await expect(page).toHaveURL(/.*tab=frd/);

    // Verify seeded FRD document card
    const frdCard = page.locator('text="Supabase Storage Architecture & Asset Pipeline FRD"').first();
    await expect(frdCard).toBeVisible({ timeout: 10000 });

    // Open FRD Reader Modal
    await frdCard.click();
    await expect(page.locator('h2:has-text("Supabase Storage Architecture")').first()).toBeVisible({ timeout: 8000 });
    await expect(page.locator("text=API Endpoints, text=Signed-URL").first()).toBeVisible();

    // Close reader modal
    await page.locator('button:has-text("Close Reader"), button[aria-label="Close"]').first().click();
    await page.waitForTimeout(300);

    // Verify "New FRD" button opens editor with FRD template option
    const newFrdBtn = page.locator('button:has-text("New FRD")');
    await expect(newFrdBtn).toBeVisible();
    await newFrdBtn.click();

    await expect(page.locator('button:has-text("FRD Template")').first()).toBeVisible({ timeout: 6000 });
    await page.locator('button:has-text("Cancel")').first().click();
  });

  /* -------------------------------------------------------------------------- */
  /* Wireframes & Interactive Prototypes                                        */
  /* -------------------------------------------------------------------------- */
  test("Wireframes View: should filter by device frame and open fullscreen lightbox preview", async ({ page }) => {
    await switchProjectTab(page, "Wireframes & Mockups");
    await expect(page).toHaveURL(/.*tab=wireframes/);

    // Verify wireframe cards are rendered with device frames
    const wireframeCard = page.locator('text="Desktop Sprint Board & Task Drawer"').first();
    await expect(wireframeCard).toBeVisible({ timeout: 10000 });

    // Test device filter pills (Desktop, Mobile, Tablet)
    const mobileTab = page.locator('button:has-text("Mobile")').first();
    await expect(mobileTab).toBeVisible();
    await mobileTab.click();
    await page.waitForTimeout(400);

    await expect(page.locator('text="Mobile Responsive Task Details Modal"').first()).toBeVisible();

    // Switch back to "All" devices
    await page.locator('button:has-text("All")').first().click();
    await page.waitForTimeout(400);

    // Click wireframe card to open Fullscreen Lightbox Modal
    await wireframeCard.click();
    await expect(page.locator('h3:has-text("Desktop Sprint Board & Task Drawer")')).toBeVisible({ timeout: 8000 });

    // Close lightbox
    await page.keyboard.press("Escape");
    await page.waitForTimeout(300);

    // Open "New Wireframe" Modal
    const newWireframeBtn = page.locator('button:has-text("New Wireframe")');
    await expect(newWireframeBtn).toBeVisible();
    await newWireframeBtn.click();

    await expect(page.locator('h2:has-text("New Wireframe / Mockup")')).toBeVisible({ timeout: 6000 });
    await expect(page.locator('button:has-text("Start from Scratch")')).toBeVisible();
    await expect(page.locator('button:has-text("Figma Prototype")')).toBeVisible();
    await expect(page.locator('button:has-text("Image Upload")')).toBeVisible();

    // Verify starting from scratch does not require an image or figma link
    await page.locator('button:has-text("Start from Scratch")').click();
    await expect(page.locator("text=Starting from Scratch")).toBeVisible();

    // Close modal
    await page.locator('button:has-text("Cancel")').first().click();
  });

  /* -------------------------------------------------------------------------- */
  /* Roadmap & Quarterly Milestones                                             */
  /* -------------------------------------------------------------------------- */
  test("Roadmap View: should render summary metrics, milestones, and toggle deliverables", async ({ page }) => {
    await switchProjectTab(page, "Roadmap & Milestones");
    await expect(page).toHaveURL(/.*tab=roadmap/);

    // Verify top metrics bar
    await expect(page.locator("text=Total Milestones").first()).toBeVisible({ timeout: 10000 });
    await expect(page.locator("text=Overall Progress").first()).toBeVisible();

    // Verify seeded milestones
    const q1Milestone = page.locator('text="Q1 2026: Foundation & Real-Time Kanban"').first();
    await expect(q1Milestone).toBeVisible({ timeout: 8000 });

    // Verify deliverables checklist
    const deliverableCheckbox = page.locator('input[type="checkbox"]').first();
    await expect(deliverableCheckbox).toBeVisible();

    // Open "New Milestone" Modal
    const newMilestoneBtn = page.locator('button:has-text("New Milestone")');
    await expect(newMilestoneBtn).toBeVisible();
    await newMilestoneBtn.click();

    await expect(page.locator('h2:has-text("New Roadmap Milestone")')).toBeVisible({ timeout: 6000 });
    await expect(page.locator("text=Target Quarter").first()).toBeVisible();
    await expect(page.locator("text=Key Deliverables & Acceptance Checklist").first()).toBeVisible();

    // Close modal
    await page.locator('button:has-text("Cancel")').first().click();
  });
});
