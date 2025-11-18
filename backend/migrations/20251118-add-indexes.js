module.exports = {
  up: async ({ context: queryInterface }) => {
    await queryInterface.addIndex('IranDrugs', ['genericName'], { name: 'idx_iran_drugs_generic_name' }).catch(() => {});
    await queryInterface.addIndex('IranDrugs', ['genericNameFa'], { name: 'idx_iran_drugs_generic_name_fa' }).catch(() => {});
    await queryInterface.addIndex('IranDrugs', ['brandName'], { name: 'idx_iran_drugs_brand_name' }).catch(() => {});
    await queryInterface.addIndex('IranDrugs', ['brandNameFa'], { name: 'idx_iran_drugs_brand_name_fa' }).catch(() => {});
    await queryInterface.addIndex('IranDrugs', ['supplier'], { name: 'idx_iran_drugs_supplier' }).catch(() => {});
    await queryInterface.addIndex('IranDrugs', ['genericCode'], { name: 'idx_iran_drugs_generic_code' }).catch(() => {});

    await queryInterface.addIndex('Products', ['name'], { name: 'idx_products_name' }).catch(() => {});
    await queryInterface.addIndex('Products', ['category'], { name: 'idx_products_category' }).catch(() => {});
    await queryInterface.addIndex('Products', ['supplier'], { name: 'idx_products_supplier' }).catch(() => {});
  },
  down: async ({ context: queryInterface }) => {
    await queryInterface.removeIndex('IranDrugs', 'idx_iran_drugs_generic_name').catch(() => {});
    await queryInterface.removeIndex('IranDrugs', 'idx_iran_drugs_generic_name_fa').catch(() => {});
    await queryInterface.removeIndex('IranDrugs', 'idx_iran_drugs_brand_name').catch(() => {});
    await queryInterface.removeIndex('IranDrugs', 'idx_iran_drugs_brand_name_fa').catch(() => {});
    await queryInterface.removeIndex('IranDrugs', 'idx_iran_drugs_supplier').catch(() => {});
    await queryInterface.removeIndex('IranDrugs', 'idx_iran_drugs_generic_code').catch(() => {});

    await queryInterface.removeIndex('Products', 'idx_products_name').catch(() => {});
    await queryInterface.removeIndex('Products', 'idx_products_category').catch(() => {});
    await queryInterface.removeIndex('Products', 'idx_products_supplier').catch(() => {});
  }
};